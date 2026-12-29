import { jest } from '@jest/globals';
import { LH_SYNC_CONCURRENCY, LH_TIMEOUT_MS } from './lh.constants.js';
import {
  outcomeOf,
  PROBE_NOTICE_LIMIT,
  probeAuthorized,
  probeLhNotices,
  type ProbeTarget,
  queryOf,
} from './lh-region-probe.js';

type Fetch = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

const SERVICE_KEY = 'service-key-must-not-leak-0123456789';
const payloadOf = (panId: string) => ({
  notice: { PAN_ID: panId, SPL_INF_TP_CD: '062', CCR_CNNT_SYS_DS_CD: '03', UPP_AIS_TP_CD: '06', AIS_TP_CD: '07' },
  queryRegion: '11',
});
const targetsOf = (count: number): ProbeTarget[] =>
  Array.from({ length: count }, (_, i) => ({ sourceKey: `03:${i}`, payload: payloadOf(`P${i}`) }));
const lhJson = (ssCode: string) =>
  JSON.stringify([{ dsList: [{ PAN_NM: '행복주택' }] }, { resHeader: [{ SS_CODE: ssCode }] }]);
const flush = () => new Promise((resolve) => setImmediate(resolve));
const socketClosed = () =>
  new TypeError(`fetch failed ${SERVICE_KEY}`, {
    cause: Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' }),
  });
/** Vercel Hobby 함수 한 번의 최대 실행 시간(Fluid) */
const VERCEL_FUNCTION_MAX_MS = 300_000;

/** 시간 계산은 뺄셈뿐이라, 시계를 멈춰 동시 호출의 순서와 상관없이 결과를 고정한다 */
const frozenClock = () => 0;

describe('LH 지역 진단', () => {
  it('목록 행에서 상세·공급정보 조회 조건만 꺼내고, 행이 없으면 부르지 않는다', () => {
    expect(queryOf(payloadOf('P1'))).toEqual({
      SPL_INF_TP_CD: '062',
      CCR_CNNT_SYS_DS_CD: '03',
      PAN_ID: 'P1',
      UPP_AIS_TP_CD: '06',
      AIS_TP_CD: '07',
    });
    expect(queryOf(null)).toBeNull();
    expect(queryOf({ notice: { SPL_INF_TP_CD: '062' } })).toBeNull();
  });

  it('상세·공급정보를 불러 상태·판정·시간·바이트 수를 남기고, 실패는 원인만 남긴다', async () => {
    const body = lhJson('Y');
    const fetchFn = jest.fn<Fetch>().mockResolvedValueOnce(new Response(body)).mockRejectedValueOnce(socketClosed());
    const { results, skipped } = await probeLhNotices(
      [{ sourceKey: '03:A', payload: payloadOf('P1') }],
      SERVICE_KEY,
      fetchFn,
      frozenClock,
    );
    expect(results).toEqual([
      {
        sourceKey: '03:A',
        api: 'DETAIL',
        status: 200,
        outcome: 'OK',
        cause: null,
        headersMs: 0,
        totalMs: 0,
        bytes: Buffer.byteLength(body),
      },
      {
        sourceKey: '03:A',
        api: 'SUPPLY',
        status: null,
        outcome: null,
        cause: 'TypeError UND_ERR_SOCKET',
        headersMs: null,
        totalMs: 0,
        bytes: null,
      },
    ]);
    expect(Buffer.byteLength(body)).toBeGreaterThan(body.length);
    expect(skipped).toEqual([]);
    expect(JSON.stringify(results)).not.toContain(SERVICE_KEY);
    expect(fetchFn.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      '/B552555/lhLeaseNoticeDtlInfo1/getLeaseNoticeDtlInfo1',
      '/B552555/lhLeaseNoticeSplInfo1/getLeaseNoticeSplInfo1',
    ]);
    const sentQuery = { serviceKey: SERVICE_KEY, ...queryOf(payloadOf('P1')) };
    for (const [url] of fetchFn.mock.calls) expect(Object.fromEntries(new URL(url).searchParams)).toEqual(sentQuery);
  });

  it('본문을 받다 끊기면 받은 상태 코드와 원인을 함께 남긴다', async () => {
    const cutBody = new ReadableStream({ start: (controller) => controller.error(socketClosed()) });
    const fetchFn = jest.fn<Fetch>(() => Promise.resolve(new Response(cutBody)));
    const { results } = await probeLhNotices(targetsOf(1), SERVICE_KEY, fetchFn, frozenClock);
    expect(results[0]).toEqual({
      sourceKey: '03:0',
      api: 'DETAIL',
      status: 200,
      outcome: null,
      cause: 'TypeError UND_ERR_SOCKET',
      headersMs: 0,
      totalMs: 0,
      bytes: null,
    });
  });

  it('HTTP 200이어도 게이트웨이 오류·처리 실패면 받은 것으로 치지 않고, 인증키가 섞일 수 있는 문구는 버린다', () => {
    const ok = { ok: true, status: 200 };
    expect(outcomeOf(ok, lhJson('Y'))).toBe('OK');
    expect(outcomeOf(ok, '{}')).toBe('OK');
    expect(outcomeOf(ok, lhJson('N'))).toBe('LH_STATUS_N');
    expect(outcomeOf({ ok: false, status: 503 }, '')).toBe('HTTP_503');
    expect(
      outcomeOf(ok, '<OpenAPI_ServiceResponse><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg>'),
    ).toBe('GATEWAY_SERVICE_KEY_IS_NOT_REGISTERED_ERROR');
    expect(outcomeOf(ok, `<errMsg>bad key ${SERVICE_KEY}</errMsg>`)).toBe('GATEWAY_UNKNOWN');
    expect(outcomeOf(ok, `<errMsg>${SERVICE_KEY.toUpperCase()}</errMsg>`)).toBe('GATEWAY_UNKNOWN');
    expect(outcomeOf(ok, 'not json')).toBe('GATEWAY_UNKNOWN');
  });

  it(`실제 수집처럼 공고 ${LH_SYNC_CONCURRENCY}건을, 공고 안에서는 상세·공급정보를 함께 부른다`, async () => {
    const pending: ((response: Response) => void)[] = [];
    const fetchFn = jest.fn<Fetch>(() => new Promise<Response>((resolve) => pending.push(resolve)));
    const report = probeLhNotices(targetsOf(PROBE_NOTICE_LIMIT), SERVICE_KEY, fetchFn, frozenClock);
    expect(fetchFn).toHaveBeenCalledTimes(LH_SYNC_CONCURRENCY * 2);
    // 나중에 부른 것부터 끝나도 결과는 공고 순서대로다
    for (let release = pending.pop(); release !== undefined; release = pending.pop()) {
      release(new Response('{}'));
      await flush();
    }
    const { results } = await report;
    expect(results.map(({ sourceKey, api }) => `${sourceKey}/${api}`)).toEqual(
      targetsOf(PROBE_NOTICE_LIMIT).flatMap(({ sourceKey }) => [`${sourceKey}/DETAIL`, `${sourceKey}/SUPPLY`]),
    );
  });

  it('모두 시간 초과까지 걸려도 Vercel 함수 한 번 안에 끝난다', () => {
    const rounds = Math.ceil(PROBE_NOTICE_LIMIT / LH_SYNC_CONCURRENCY);
    expect(rounds * LH_TIMEOUT_MS).toBeLessThan(VERCEL_FUNCTION_MAX_MS);
  });

  it(`한 번에 ${PROBE_NOTICE_LIMIT}건까지만 고르고, 조회 조건이 없는 행은 부르지 않은 채 따로 알린다`, async () => {
    const fetchFn = jest.fn<Fetch>(() => Promise.resolve(new Response('{}')));
    const targets = targetsOf(PROBE_NOTICE_LIMIT + 3);
    targets[1] = { sourceKey: '03:no-row', payload: null };
    const { results, skipped } = await probeLhNotices(targets, SERVICE_KEY, fetchFn, frozenClock);
    expect(fetchFn).toHaveBeenCalledTimes((PROBE_NOTICE_LIMIT - 1) * 2);
    expect(results).toHaveLength((PROBE_NOTICE_LIMIT - 1) * 2);
    expect(skipped).toEqual(['03:no-row']);
  });

  it('비밀값이 없거나 짧거나 틀리면 경로를 열지 않는다', () => {
    const secret = 'x'.repeat(32);
    expect(probeAuthorized(secret, secret)).toBe(true);
    expect(probeAuthorized(undefined, secret)).toBe(false);
    expect(probeAuthorized('', '')).toBe(false);
    expect(probeAuthorized('short-secret', 'short-secret')).toBe(false);
    expect(probeAuthorized(secret, undefined)).toBe(false);
    expect(probeAuthorized(secret, `${secret}y`)).toBe(false);
  });

  it('등록한 비밀값 끝에 줄바꿈·공백이 붙어도 맞게 보고, 공백뿐이면 열지 않는다', () => {
    const secret = 'x'.repeat(32);
    expect(probeAuthorized(`${secret}\n`, secret)).toBe(true);
    expect(probeAuthorized(' '.repeat(40), '')).toBe(false);
  });
});
