import { createHash, timingSafeEqual } from 'node:crypto';
import { networkCauseOf } from '../network-error.js';
import { gatewayErrorOf } from './lh-api.client.js';
import { LH_API_URL, LH_SUCCESS_CODE, LH_SYNC_CONCURRENCY, LH_TIMEOUT_MS } from './lh.constants.js';
import { datasetsOf } from './lh-raw.js';

/**
 * 임시 진단 — 미국 GitHub 실행기에서 날마다 10초에 끊기는 LH 공고를 싱가포르(Vercel 함수)에서 부르면 받아지는지 잰다.
 * 확인이 끝나면 이 파일과 경로를 지운다(배포 계획 미결 12)
 */

/** 공고 5건 ÷ 동시 4건 = 최대 2바퀴 × 60초라 Vercel 함수 한 번(최대 300초) 안에 끝난다 */
export const PROBE_NOTICE_LIMIT = 5;
/** 수집기가 네트워크 오류로 남긴 실패만 다시 불러 본다 */
export const PROBE_FAILURE_CODE = 'NETWORK';
/** 목록 단계 실패(`list:지역:유형`)는 다시 부를 공고가 없다 */
export const LH_LIST_FAILURE_KEY_PREFIX = 'list:';
/** 짧은 비밀값은 맞혀질 수 있어 등록돼 있어도 경로를 열지 않는다 */
const MIN_PROBE_SECRET_LENGTH = 32;

const PROBED_APIS = ['DETAIL', 'SUPPLY'] as const;
const LIST_ROW_FIELDS = ['SPL_INF_TP_CD', 'CCR_CNNT_SYS_DS_CD', 'PAN_ID', 'UPP_AIS_TP_CD', 'AIS_TP_CD'] as const;

/** 원천이 준 오류 이름(SERVICE_KEY_IS_NOT_REGISTERED_ERROR 등)만 싣는다 — 이 꼴이 아니면 인증키가 섞였을 수 있어 버린다 */
const GATEWAY_CODE_FORMAT = /^[A-Z]+(?:[_ ][A-Z0-9]+)+$/;
const MAX_GATEWAY_CODE_LENGTH = 64;
const SS_CODE_FORMAT = /^[A-Z0-9]{1,8}$/;

const digestOf = (value: string): Buffer => createHash('sha256').update(value).digest();

/**
 * 비밀값이 없거나(등록 전·확인 뒤) 틀리면 같은 404 — 경로가 있는지조차 드러내지 않는다. Node가 요청 헤더 값의 앞뒤 공백을
 * 잘라 오므로, 등록한 값 끝에 줄바꿈이 붙어도 맞게 같이 자른다
 */
export const probeAuthorized = (expected: string | undefined, given: string | undefined): boolean => {
  const secret = expected?.trim();
  return (
    secret !== undefined &&
    secret.length >= MIN_PROBE_SECRET_LENGTH &&
    given !== undefined &&
    timingSafeEqual(digestOf(secret), digestOf(given))
  );
};

export interface ProbeTarget {
  sourceKey: string;
  /** sync_failures.payload — 수집기가 남긴 { notice: 목록 행, queryRegion } */
  payload: unknown;
}

export interface ProbeResult {
  sourceKey: string;
  api: (typeof PROBED_APIS)[number];
  status: number | null;
  /** 실제 수집이 받은 것으로 치는지(OK). 수집은 일시 오류를 다시 부르지만 진단은 한 번만 부른 결과다. 본문을 못 받았으면 null */
  outcome: string | null;
  cause: string | null;
  headersMs: number | null;
  totalMs: number;
  bytes: number | null;
}

export interface ProbeReport {
  results: ProbeResult[];
  /** 고른 실패 행 중 조회 조건(목록 행)이 없어 부르지 못한 것 — 결과가 비었을 때 '실패 없음'과 가르려고 남긴다 */
  skipped: string[];
}

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

interface ProbeContext {
  serviceKey: string;
  fetchFn: FetchFn;
  now: () => number;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** 목록 행에서 상세·공급정보 조회 조건만 꺼낸다. 행이 없거나 PAN_ID가 없으면 부를 수 없다 */
export const queryOf = (payload: unknown): Record<string, string> | null => {
  const notice = isRecord(payload) ? payload.notice : undefined;
  if (!isRecord(notice) || typeof notice.PAN_ID !== 'string') return null;
  return Object.fromEntries(
    LIST_ROW_FIELDS.map((field) => [field, typeof notice[field] === 'string' ? notice[field] : '']),
  );
};

/** 실제 수집과 같은 기준 — HTTP 200이어도 게이트웨이 XML 오류나 SS_CODE 실패면 받은 것이 아니다 */
export const outcomeOf = (response: Pick<Response, 'ok' | 'status'>, body: string): string => {
  if (!response.ok) return `HTTP_${response.status}`;
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    const code = gatewayErrorOf(body);
    const isSafeCode = code.length <= MAX_GATEWAY_CODE_LENGTH && GATEWAY_CODE_FORMAT.test(code);
    return `GATEWAY_${isSafeCode ? code : 'UNKNOWN'}`;
  }
  const ssCode = datasetsOf(json).get('resHeader')?.[0]?.SS_CODE;
  if (ssCode === undefined || ssCode === LH_SUCCESS_CODE) return 'OK';
  return `LH_STATUS_${SS_CODE_FORMAT.test(ssCode) ? ssCode : 'UNKNOWN'}`;
};

/** 요청 주소에 인증키가 있어 결과에는 주소를 싣지 않는다 */
const probeOnce = async (
  api: ProbeResult['api'],
  sourceKey: string,
  query: Record<string, string>,
  { serviceKey, fetchFn, now }: ProbeContext,
): Promise<ProbeResult> => {
  const url = `${LH_API_URL[api]}?${new URLSearchParams({ serviceKey, ...query })}`;
  const startedAt = now();
  let response: Response | undefined;
  let headersMs: number | null = null;
  let body: string;
  try {
    response = await fetchFn(url, { signal: AbortSignal.timeout(LH_TIMEOUT_MS) });
    headersMs = Math.round(now() - startedAt);
    body = await response.text();
  } catch (error) {
    // 본문을 받다 끊겼으면 이미 받은 상태 코드도 남긴다 — 응답 전에 끊겼는지와 가르는 단서다
    return {
      sourceKey,
      api,
      status: response?.status ?? null,
      outcome: null,
      cause: networkCauseOf(error),
      headersMs,
      totalMs: Math.round(now() - startedAt),
      bytes: null,
    };
  }
  return {
    sourceKey,
    api,
    status: response.status,
    outcome: outcomeOf(response, body),
    cause: null,
    headersMs,
    totalMs: Math.round(now() - startedAt),
    bytes: Buffer.byteLength(body),
  };
};

/**
 * 실제 수집처럼 공고 4건을, 공고 안에서는 상세·공급정보를 함께 부른다 — 동시 연결 수가 달라 미국 결과와 어긋나지 않게.
 * 수집과 달리 한쪽이 실패해도 다른 쪽을 끝까지 재서 둘 다 남긴다
 */
export const probeLhNotices = async (
  targets: readonly ProbeTarget[],
  serviceKey: string,
  fetchFn: FetchFn = (url, init) => fetch(url, init),
  now: () => number = () => performance.now(),
): Promise<ProbeReport> => {
  const picked = targets.slice(0, PROBE_NOTICE_LIMIT).map(({ sourceKey, payload }) => ({
    sourceKey,
    query: queryOf(payload),
  }));
  const queue = picked.flatMap(({ sourceKey, query }) => (query === null ? [] : [{ sourceKey, query }]));
  const probes = [...queue];
  const resultsByKey = new Map<string, ProbeResult[]>();
  const context = { serviceKey, fetchFn, now };
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const { sourceKey, query } = next;
      resultsByKey.set(
        sourceKey,
        await Promise.all(PROBED_APIS.map((api) => probeOnce(api, sourceKey, query, context))),
      );
    }
  };
  await Promise.all(Array.from({ length: LH_SYNC_CONCURRENCY }, worker));
  return {
    results: probes.flatMap(({ sourceKey }) => resultsByKey.get(sourceKey) ?? []),
    skipped: picked.filter(({ query }) => query === null).map(({ sourceKey }) => sourceKey),
  };
};
