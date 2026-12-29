import { jest } from '@jest/globals';
import { LhApiClient, LhApiError } from './lh-api.client.js';

const SERVICE_KEY = 'test-key-0123456789';

const fakeFetch = (body: string, status = 200) =>
  jest.fn<(url: string, init: { signal: AbortSignal }) => Promise<Response>>(() =>
    Promise.resolve(new Response(body, { status })),
  );

const noSleep = () => jest.fn<(ms: number) => Promise<void>>(() => Promise.resolve());

/** 시도마다 걸린 시간을 0으로 고정해 메시지 단언이 실제 시계에 흔들리지 않게 */
const frozenClock = () => 0;

const LIST_QUERY = { region: '11', upperType: '06', from: '20250101', to: '20261106', page: 1 };

const expectNoKey = (error: unknown) => {
  expect(error).toBeInstanceOf(LhApiError);
  expect(String(error)).not.toContain(SERVICE_KEY);
};

describe('LH API 클라이언트', () => {
  it('목록은 활용 가이드의 날짜 조건 이름과 쪽 크기로 묻고, dsList 행을 준다', async () => {
    const fetchFn = fakeFetch(JSON.stringify([{ dsSch: [{}] }, { dsList: [{ PAN_ID: '1', RNUM: 1 }], resHeader: [] }]));
    const client = new LhApiClient(SERVICE_KEY, fetchFn);
    const rows = await client.listNotices({ region: '11', upperType: '06', from: '20250101', to: '20261106', page: 2 });
    expect(rows).toEqual([{ PAN_ID: '1', RNUM: '1' }]);
    const url = new URL(fetchFn.mock.calls[0][0]);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      serviceKey: SERVICE_KEY,
      PG_SZ: '100',
      PAGE: '2',
      CNP_CD: '11',
      UPP_AIS_TP_CD: '06',
      PAN_ST_DT: '20250101',
      PAN_ED_DT: '20261106',
    });
  });

  it('상세·공급정보는 목록 행의 재조회 코드로 묻는다', async () => {
    const fetchFn = fakeFetch('[]');
    const notice = {
      PAN_ID: 'P',
      CCR_CNNT_SYS_DS_CD: '03',
      SPL_INF_TP_CD: '062',
      UPP_AIS_TP_CD: '06',
      AIS_TP_CD: '07',
    };
    const bundle = await new LhApiClient(SERVICE_KEY, fetchFn).bundleOf(notice, '11');
    expect(bundle).toEqual({ queryRegion: '11', notice, detail: [], supply: [] });
    for (const [url] of fetchFn.mock.calls) {
      expect(new URL(url).searchParams.get('PAN_ID')).toBe('P');
      expect(new URL(url).searchParams.get('CCR_CNNT_SYS_DS_CD')).toBe('03');
    }
  });

  it('게이트웨이의 XML 오류는 오류 코드로 알리고, 인증키를 싣지 않는다', async () => {
    const xml = `<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></cmmMsgHeader></OpenAPI_ServiceResponse>`;
    const error = await new LhApiClient(SERVICE_KEY, fakeFetch(xml))
      .listNotices({ region: '11', upperType: '06', from: '20250101', to: '20261106', page: 1 })
      .catch((caught: unknown) => caught);
    expectNoKey(error);
    expect(error).toMatchObject({ code: 'SERVICE_KEY_IS_NOT_REGISTERED_ERROR' });
  });

  it('HTTP 200이어도 응답 머리가 처리 실패(SS_CODE)면 빈 본문을 믿지 않고 오류로 올린다', async () => {
    const body = JSON.stringify([{ dsSch: [{}] }, { resHeader: [{ RS_DTTM: '20261106', SS_CODE: 'N' }] }]);
    const error = await new LhApiClient(SERVICE_KEY, fakeFetch(body))
      .listNotices({ region: '11', upperType: '06', from: '20250101', to: '20261106', page: 1 })
      .catch((caught: unknown) => caught);
    expectNoKey(error);
    expect(error).toMatchObject({ code: 'LH_STATUS_N', message: 'LH 목록 API가 처리 실패(SS_CODE N)를 알렸다' });
  });

  it('상세는 되고 공급정보만 처리 실패면 어느 API인지 알린다', async () => {
    const failed = JSON.stringify([{ dsSch: [{}] }, { resHeader: [{ SS_CODE: 'N' }] }]);
    const fetchFn = jest.fn((url: string) =>
      Promise.resolve(new Response(url.includes('SplInfo') ? failed : '[]', { status: 200 })),
    );
    const error = await new LhApiClient(SERVICE_KEY, fetchFn)
      .bundleOf({ PAN_ID: 'P', CCR_CNNT_SYS_DS_CD: '03' }, '11')
      .catch((caught: unknown) => caught);
    expectNoKey(error);
    expect(error).toMatchObject({ code: 'LH_STATUS_N', message: 'LH 공급정보 API가 처리 실패(SS_CODE N)를 알렸다' });
  });

  it('HTTP 오류와 네트워크 오류도 주소 없이 알린다', async () => {
    const httpError = await new LhApiClient(SERVICE_KEY, fakeFetch('Gateway Timeout', 504), noSleep())
      .listNotices(LIST_QUERY)
      .catch((caught: unknown) => caught);
    expectNoKey(httpError);
    expect(httpError).toMatchObject({ code: 'HTTP_504' });

    const failing = jest.fn((url: string) => Promise.reject(new TypeError(`fetch failed: ${url}`)));
    const networkError = await new LhApiClient(SERVICE_KEY, failing, noSleep())
      .listNotices(LIST_QUERY)
      .catch((caught: unknown) => caught);
    expectNoKey(networkError);
    expect(networkError).toMatchObject({ code: 'NETWORK' });
  });

  describe('일시적인 실패는 같은 실행에서 다시 부른다', () => {
    type Fetch = (url: string, init: { signal: AbortSignal }) => Promise<Response>;
    const resetError = () =>
      new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
    const listBody = JSON.stringify([{ dsSch: [{}] }, { dsList: [{ PAN_ID: '1' }], resHeader: [] }]);
    /** 헤더는 받았는데 본문을 받다가 연결이 끊긴 응답 */
    const brokenBody = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.error(resetError());
          },
        }),
      );
    const failureOf = (client: LhApiClient) => client.listNotices(LIST_QUERY).catch((caught: unknown) => caught);

    it('연결이 끊기면 2초·4초 쉬고 다시 불러, 그 안에 되면 결과를 준다', async () => {
      const fetchFn = jest
        .fn<Fetch>()
        .mockRejectedValueOnce(resetError())
        .mockRejectedValueOnce(resetError())
        .mockResolvedValueOnce(new Response(listBody));
      const sleepFn = noSleep();
      const rows = await new LhApiClient(SERVICE_KEY, fetchFn, sleepFn).listNotices(LIST_QUERY);
      expect(rows).toEqual([{ PAN_ID: '1' }]);
      expect(sleepFn.mock.calls).toEqual([[2_000], [4_000]]);
    });

    it('세 번 모두 끊기면 원인 코드·끊긴 단계·시도 횟수를 남기고 실패한다', async () => {
      const fetchFn = jest.fn<Fetch>(() => Promise.reject(resetError()));
      const error = await failureOf(new LhApiClient(SERVICE_KEY, fetchFn, noSleep(), frozenClock));
      expectNoKey(error);
      expect(error).toMatchObject({
        code: 'NETWORK',
        message: 'LH 목록 API에 닿지 못했다(TypeError ECONNRESET, 응답 전, 0·0·0초, 3번 시도)',
      });
      expect(fetchFn).toHaveBeenCalledTimes(3);
    });

    it('본문을 받다 끊겨도 다시 부르고, 끊긴 단계를 본문 중으로 남긴다', async () => {
      const recovering = jest
        .fn<Fetch>()
        .mockResolvedValueOnce(brokenBody())
        .mockResolvedValueOnce(new Response(listBody));
      await expect(new LhApiClient(SERVICE_KEY, recovering, noSleep()).listNotices(LIST_QUERY)).resolves.toEqual([
        { PAN_ID: '1' },
      ]);

      const alwaysBroken = jest.fn<Fetch>(() => Promise.resolve(brokenBody()));
      expect(await failureOf(new LhApiClient(SERVICE_KEY, alwaysBroken, noSleep(), frozenClock))).toMatchObject({
        code: 'NETWORK',
        message: 'LH 목록 API에 닿지 못했다(TypeError ECONNRESET, 본문 중, 0·0·0초, 3번 시도)',
      });
    });

    it.each([502, 503, 504])('%i는 다시 부르고, 회복하면 결과를 준다', async (status) => {
      const fetchFn = jest
        .fn<Fetch>()
        .mockResolvedValueOnce(new Response('', { status }))
        .mockResolvedValueOnce(new Response(listBody));
      await expect(new LhApiClient(SERVICE_KEY, fetchFn, noSleep()).listNotices(LIST_QUERY)).resolves.toEqual([
        { PAN_ID: '1' },
      ]);
      expect(fetchFn).toHaveBeenCalledTimes(2);
    });

    it('일시적 서버 오류가 세 번 이어지면 시도 횟수와 함께 실패하고, 404는 다시 부르지 않는다', async () => {
      const unavailable = fakeFetch('Service Unavailable', 503);
      expect(await failureOf(new LhApiClient(SERVICE_KEY, unavailable, noSleep(), frozenClock))).toMatchObject({
        code: 'HTTP_503',
        message: 'LH 목록 API가 503로 응답했다(0·0·0초, 3번 시도)',
      });
      expect(unavailable).toHaveBeenCalledTimes(3);

      const notFound = fakeFetch('Not Found', 404);
      expect(await failureOf(new LhApiClient(SERVICE_KEY, notFound, noSleep()))).toMatchObject({ code: 'HTTP_404' });
      expect(notFound).toHaveBeenCalledTimes(1);
    });

    it('10초 이상 걸린 뒤 실패한 시도(시간 초과·느린 504)는 원천이 멈춘 것으로 보고 다시 부르지 않는다', async () => {
      let clock = 0;
      const now = () => clock;
      const hanging = jest.fn<Fetch>(() => {
        clock += 60_000;
        return Promise.reject(new DOMException('signal timed out', 'TimeoutError'));
      });
      expect(await failureOf(new LhApiClient(SERVICE_KEY, hanging, noSleep(), now))).toMatchObject({
        code: 'NETWORK',
        message: 'LH 목록 API에 닿지 못했다(TimeoutError, 응답 전, 60초, 1번 시도)',
      });
      expect(hanging).toHaveBeenCalledTimes(1);

      const slowGateway = jest.fn<Fetch>(() => {
        clock += 30_000;
        return Promise.resolve(new Response('', { status: 504 }));
      });
      expect(await failureOf(new LhApiClient(SERVICE_KEY, slowGateway, noSleep(), now))).toMatchObject({
        code: 'HTTP_504',
        message: 'LH 목록 API가 504로 응답했다(30초, 1번 시도)',
      });
      expect(slowGateway).toHaveBeenCalledTimes(1);
    });

    it('느린 실패는 연결이 닫힌 경우도 다시 부르지 않고, 시도마다 걸린 초를 남긴다', async () => {
      let clock = 0;
      const now = () => clock;
      const socketClosed = () =>
        new TypeError('fetch failed', {
          cause: Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' }),
        });
      const slowlyClosing = jest.fn<Fetch>(() => {
        clock += 15_000;
        return Promise.reject(socketClosed());
      });
      expect(await failureOf(new LhApiClient(SERVICE_KEY, slowlyClosing, noSleep(), now))).toMatchObject({
        code: 'NETWORK',
        message: 'LH 목록 API에 닿지 못했다(TypeError UND_ERR_SOCKET, 응답 전, 15초, 1번 시도)',
      });
      expect(slowlyClosing).toHaveBeenCalledTimes(1);

      // 9,999ms는 빠른 실패라 다시 부르고, 10,000ms는 느린 실패라 시도 한도(3번)가 남아도 멈춘다
      const atBoundary = jest
        .fn<Fetch>()
        .mockImplementationOnce(() => {
          clock += 9_999;
          return Promise.reject(socketClosed());
        })
        .mockImplementationOnce(() => {
          clock += 10_000;
          return Promise.reject(socketClosed());
        });
      expect(await failureOf(new LhApiClient(SERVICE_KEY, atBoundary, noSleep(), now))).toMatchObject({
        message: 'LH 목록 API에 닿지 못했다(TypeError UND_ERR_SOCKET, 응답 전, 9·10초, 2번 시도)',
      });
      expect(atBoundary).toHaveBeenCalledTimes(2);
    });

    it('상세·공급정보 중 하나가 실패하면 남은 쪽은 취소하고 다시 부르지 않는다', async () => {
      const notice = {
        PAN_ID: 'P',
        CCR_CNNT_SYS_DS_CD: '03',
        SPL_INF_TP_CD: '062',
        UPP_AIS_TP_CD: '06',
        AIS_TP_CD: '07',
      };
      const fetchFn = jest.fn<Fetch>((url, init) => {
        if (url.includes('getLeaseNoticeDtlInfo1')) return Promise.resolve(new Response('Not Found', { status: 404 }));
        return new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () =>
            reject(new DOMException('This operation was aborted', 'AbortError')),
          );
        });
      });
      const sleepFn = noSleep();
      const error = await new LhApiClient(SERVICE_KEY, fetchFn, sleepFn)
        .bundleOf(notice, '11')
        .catch((caught: unknown) => caught);
      expect(error).toMatchObject({ code: 'HTTP_404' });
      expect(fetchFn.mock.calls.filter(([url]) => url.includes('getLeaseNoticeSplInfo1'))).toHaveLength(1);
      expect(sleepFn).not.toHaveBeenCalled();
    });
  });
});
