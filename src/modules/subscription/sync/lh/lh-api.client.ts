import { networkCauseOf } from '../network-error.js';
import {
  LH_API_URL,
  LH_IMAGE_TIMEOUT_MS,
  LH_PAGE_SIZE,
  LH_SUCCESS_CODE,
  LH_TIMEOUT_MS,
  LH_TRANSIENT_HTTP_STATUSES,
  LH_TRANSIENT_MAX_RETRIES,
  LH_TRANSIENT_RETRY_BASE_MS,
  LH_TRANSIENT_SLOW_FAILURE_MS,
} from './lh.constants.js';
import { datasetsOf, type LhNoticeBundle, type LhRow } from './lh-raw.js';

/** 요청 주소에 인증키가 들어 있어, 오류에는 주소·원문 대신 원천이 준 오류 코드만 싣는다 */
export class LhApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'LhApiError';
  }
}

export interface LhListQuery {
  /** 조회 지역 CNP_CD(11·28·41) */
  region: string;
  /** 상위 유형 UPP_AIS_TP_CD(05·06·13·39) */
  upperType: string;
  /** 공고 게시일 범위 YYYYMMDD */
  from: string;
  to: string;
  page: number;
}

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>;
type SleepFn = (ms: number) => Promise<void>;

const sleep: SleepFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const MS_PER_SECOND = 1_000;

/**
 * 시도마다 걸린 초('0·9·10초'). 원천이 몇 초 만에 끊는지가 원인을 좁히는 단서다. 내림이라 10초 이상(느린 실패, 다시 부르지
 * 않음)과 표시가 어긋나지 않는다
 */
const durationsOf = (elapsedMs: readonly number[]): string =>
  `${elapsedMs.map((ms) => Math.floor(ms / MS_PER_SECOND)).join('·')}초`;

type LhApiName = keyof typeof LH_API_URL;

/** 같은 공고의 상세는 되고 공급정보만 실패하기도 해(전국 매입임대의 SS_CODE N), 어느 API인지 기록에 남긴다 */
const LH_API_LABEL: Readonly<Record<LhApiName, string>> = { LIST: '목록', DETAIL: '상세', SUPPLY: '공급정보' };

/** data.go.kr은 인증 실패 등을 JSON이 아니라 XML(returnAuthMsg)로 돌려준다 */
export const gatewayErrorOf = (text: string): string =>
  text.match(/<returnAuthMsg>([^<]+)<\/returnAuthMsg>/)?.[1] ??
  text.match(/<errMsg>([^<]+)<\/errMsg>/)?.[1] ??
  'UNKNOWN';

export class LhApiClient {
  constructor(
    private readonly serviceKey: string,
    private readonly fetchFn: FetchFn = (url, init) => fetch(url, init),
    private readonly sleepFn: SleepFn = sleep,
    private readonly now: () => number = Date.now,
  ) {}

  /** 공고 목록 한 쪽. 쪽 크기(LH_PAGE_SIZE)보다 적게 오면 마지막 쪽이다 */
  async listNotices({ region, upperType, from, to, page }: LhListQuery): Promise<LhRow[]> {
    // 공공데이터포털 화면의 이름이 아니라 활용 가이드의 이름(PAN_ST_DT·PAN_ED_DT)만 날짜 조건으로 먹는다
    const json = await this.request('LIST', {
      PG_SZ: String(LH_PAGE_SIZE),
      PAGE: String(page),
      CNP_CD: region,
      UPP_AIS_TP_CD: upperType,
      PAN_ST_DT: from,
      PAN_ED_DT: to,
    });
    return datasetsOf(json).get('dsList') ?? [];
  }

  /** 목록 행 하나의 상세·공급정보를 받아 정규화할 묶음으로 */
  async bundleOf(notice: LhRow, queryRegion: string): Promise<LhNoticeBundle> {
    const params = {
      SPL_INF_TP_CD: notice.SPL_INF_TP_CD ?? '',
      CCR_CNNT_SYS_DS_CD: notice.CCR_CNNT_SYS_DS_CD ?? '',
      PAN_ID: notice.PAN_ID ?? '',
      UPP_AIS_TP_CD: notice.UPP_AIS_TP_CD ?? '',
      AIS_TP_CD: notice.AIS_TP_CD ?? '',
    };
    // 한쪽이 실패하면 묶음 전체가 실패라, 남은 쪽의 요청·재시도를 멈춰 버려질 호출이 한도와 시간을 쓰지 않게 한다
    const sibling = new AbortController();
    const requestOrCancelSibling = (api: LhApiName) =>
      this.request(api, params, sibling.signal).catch((error: unknown) => {
        sibling.abort();
        throw error;
      });
    const [detail, supply] = await Promise.all([requestOrCancelSibling('DETAIL'), requestOrCancelSibling('SUPPLY')]);
    return { queryRegion, notice, detail, supply };
  }

  /** 단지 사진 보기 페이지(HTML). 공공데이터포털 API가 아니라 청약센터 페이지라 서비스 키를 붙이지 않는다 */
  async imagePageOf(url: string): Promise<string> {
    let response: Response;
    let text: string;
    try {
      response = await this.fetchFn(url, { signal: AbortSignal.timeout(LH_IMAGE_TIMEOUT_MS) });
      text = await response.text();
    } catch (error) {
      throw new LhApiError('NETWORK', `LH 단지 사진 보기 페이지에 닿지 못했다(${networkCauseOf(error)})`);
    }
    if (!response.ok)
      throw new LhApiError(`HTTP_${response.status}`, `LH 단지 사진 보기 페이지가 ${response.status}로 응답했다`);
    // 점검·차단·로그인 화면으로 넘어간 응답은 보기 페이지가 아니다
    if (response.redirected) throw new LhApiError('REDIRECTED', 'LH 단지 사진 보기 페이지가 다른 페이지로 넘겼다');
    return text;
  }

  private async request(api: LhApiName, params: Record<string, string>, cancel?: AbortSignal): Promise<unknown> {
    const label = `LH ${LH_API_LABEL[api]} API`;
    const url = `${LH_API_URL[api]}?${new URLSearchParams({ serviceKey: this.serviceKey, ...params })}`;
    let text: string;
    let response: Response;
    const elapsedMs: number[] = [];
    const waitBeforeRetry = () => this.sleepFn(LH_TRANSIENT_RETRY_BASE_MS * 2 ** (elapsedMs.length - 1));
    for (;;) {
      const startedAt = this.now();
      const timeout = AbortSignal.timeout(LH_TIMEOUT_MS);
      const signal = cancel === undefined ? timeout : AbortSignal.any([cancel, timeout]);
      const canRetry = () =>
        elapsedMs.length <= LH_TRANSIENT_MAX_RETRIES &&
        elapsedMs[elapsedMs.length - 1] < LH_TRANSIENT_SLOW_FAILURE_MS &&
        cancel?.aborted !== true;
      // 응답을 받기 전에 끊겼는지 본문을 받다 끊겼는지가 원인을 좁히는 단서라 함께 남긴다
      let stage = '응답 전';
      try {
        response = await this.fetchFn(url, { signal });
        stage = '본문 중';
        text = await response.text();
      } catch (error) {
        elapsedMs.push(this.now() - startedAt);
        if (canRetry()) {
          await waitBeforeRetry();
          continue;
        }
        throw new LhApiError(
          'NETWORK',
          `${label}에 닿지 못했다(${networkCauseOf(error)}, ${stage}, ${durationsOf(elapsedMs)}, ${elapsedMs.length}번 시도)`,
        );
      }
      elapsedMs.push(this.now() - startedAt);
      if (!LH_TRANSIENT_HTTP_STATUSES.includes(response.status) || !canRetry()) break;
      await waitBeforeRetry();
    }
    if (!response.ok) {
      throw new LhApiError(
        `HTTP_${response.status}`,
        `${label}가 ${response.status}로 응답했다(${durationsOf(elapsedMs)}, ${elapsedMs.length}번 시도)`,
      );
    }
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      const code = gatewayErrorOf(text);
      throw new LhApiError(code, `${label}가 JSON이 아닌 오류 응답을 줬다(${code})`);
    }
    // 원천이 처리 실패를 HTTP 200과 응답 머리(SS_CODE)로 알리면, 빈 본문을 '단지 없음'으로 읽지 않게 오류로 올린다
    const status = datasetsOf(json).get('resHeader')?.[0]?.SS_CODE;
    if (status !== undefined && status !== LH_SUCCESS_CODE) {
      throw new LhApiError(`LH_STATUS_${status}`, `${label}가 처리 실패(SS_CODE ${status})를 알렸다`);
    }
    return json;
  }
}
