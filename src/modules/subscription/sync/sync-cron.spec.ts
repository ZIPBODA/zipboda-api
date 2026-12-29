import { CRON_SYNC_TIME_BUDGET_MS } from '../constants.js';
import { networkCauseOf } from './network-error.js';
import { CronDeadlineError, cronAuthorized, cronSyncOptionsOf, fetchUntil, lhReadyForApplyhome } from './sync-cron.js';

const SECRET = 'c'.repeat(32);

/** 한국 시각 2026-12-30 07:30(UTC로는 12-29 22:30) — 청약홈 예약 시간대 */
const APPLYHOME_AT = new Date('2026-12-29T22:30:00Z');
/** 한국 시각 같은 날 06:30(UTC로는 전날 21:30) — LH 예약 시간대 */
const LH_SAME_KST_DAY = new Date('2026-12-29T21:30:00Z');
/** 한국 시각 전날 23:50 */
const LH_PREVIOUS_KST_DAY = new Date('2026-12-29T14:50:00Z');

describe('매일 예약 수집 경로', () => {
  it('Vercel Cron이 싣는 `Bearer <CRON_SECRET>`만 연다', () => {
    expect(cronAuthorized(SECRET, `Bearer ${SECRET}`)).toBe(true);
    expect(cronAuthorized(SECRET, SECRET)).toBe(false);
    expect(cronAuthorized(SECRET, `Bearer ${SECRET}x`)).toBe(false);
    expect(cronAuthorized(SECRET, undefined)).toBe(false);
  });

  it('비밀값이 없거나 32자보다 짧으면 맞아도 열지 않고, 끝에 붙은 줄바꿈은 잘라 본다', () => {
    expect(cronAuthorized(undefined, 'Bearer undefined')).toBe(false);
    expect(cronAuthorized('', 'Bearer ')).toBe(false);
    expect(cronAuthorized('short', 'Bearer short')).toBe(false);
    expect(cronAuthorized(`${SECRET}\n`, `Bearer ${SECRET}`)).toBe(true);
  });

  it('청약홈은 한국 날짜로 오늘 LH 수집이 끝났고 전부 실패하지 않았을 때만 돈다', () => {
    expect(lhReadyForApplyhome({ status: 'SUCCEEDED', startedAt: LH_SAME_KST_DAY }, APPLYHOME_AT)).toBe(true);
    expect(lhReadyForApplyhome({ status: 'PARTIAL', startedAt: LH_SAME_KST_DAY }, APPLYHOME_AT)).toBe(true);
    expect(lhReadyForApplyhome({ status: 'FAILED', startedAt: LH_SAME_KST_DAY }, APPLYHOME_AT)).toBe(false);
    expect(lhReadyForApplyhome({ status: 'RUNNING', startedAt: LH_SAME_KST_DAY }, APPLYHOME_AT)).toBe(false);
    expect(lhReadyForApplyhome({ status: 'SUCCEEDED', startedAt: LH_PREVIOUS_KST_DAY }, APPLYHOME_AT)).toBe(false);
    expect(lhReadyForApplyhome(null, APPLYHOME_AT)).toBe(false);
  });

  it('예약 실행은 SCHEDULE로 남기고, 바뀐 공고만 한국 날짜 기준 범위에서 짧은 시간 한도로 받는다', () => {
    expect(cronSyncOptionsOf(APPLYHOME_AT)).toEqual({
      trigger: 'SCHEDULE',
      from: '20251201',
      to: '20261230',
      full: false,
      timeBudgetMs: CRON_SYNC_TIME_BUDGET_MS,
    });
  });

  it('실행 마감이 지나면 요청을 끊고, 실패 기록에는 마감으로 끊겼다고 남는다', async () => {
    const deadline = new AbortController();
    const seen: AbortSignal[] = [];
    const fetchFn = fetchUntil(deadline.signal, (_url, init) => {
      seen.push(init.signal);
      return Promise.resolve(new Response('{}'));
    });
    const own = new AbortController();
    await fetchFn('https://example.test', { signal: own.signal });
    expect(seen[0].aborted).toBe(false);

    deadline.abort(new CronDeadlineError());
    expect(seen[0].aborted).toBe(true);
    expect(networkCauseOf(seen[0].reason)).toBe('CronDeadline');

    await fetchFn('https://example.test', { signal: new AbortController().signal });
    expect(seen[1].aborted).toBe(true);
  });
});
