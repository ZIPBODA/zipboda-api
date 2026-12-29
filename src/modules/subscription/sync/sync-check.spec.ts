import type { NoticeSourceName } from '../constants.js';
import { type CheckedRun, syncCheckOf } from './sync-check.js';
import { deferredMessageOf } from './sync-run-steps.js';

/** 한국 시각 2026-12-30 09:17 — 점검 워크플로 시각 */
const CHECK_AT = new Date('2026-12-30T00:17:00Z');
/** 한국 시각 같은 날 06:30 */
const TODAY_RUN = new Date('2026-12-29T21:30:00Z');
/** 한국 시각 전날 07:30 */
const YESTERDAY_RUN = new Date('2026-12-28T22:30:00Z');

const runOf = (status: string, startedAt = TODAY_RUN, errorMessage: string | null = null): CheckedRun => ({
  status,
  startedAt,
  errorMessage,
});
const latestOf = (lh: CheckedRun | null, applyhome: CheckedRun | null) =>
  new Map<NoticeSourceName, CheckedRun | null>([
    ['LH', lh],
    ['APPLYHOME', applyhome],
  ]);

describe('매일 수집 점검', () => {
  it('두 원천 모두 오늘 끝났으면 정상이다 — 공고 일부 실패(PARTIAL)는 평소 상태라 알리지 않는다', () => {
    expect(syncCheckOf(latestOf(runOf('PARTIAL'), runOf('SUCCEEDED')), CHECK_AT)).toEqual({
      ok: true,
      lines: ['LH: 정상(PARTIAL)', 'APPLYHOME: 정상(SUCCEEDED)'],
    });
  });

  it('오늘 실행이 없거나(어제 것뿐) 끝나지 않았거나 실패면 알린다', () => {
    const check = syncCheckOf(
      latestOf(runOf('SUCCEEDED', YESTERDAY_RUN), runOf('FAILED', TODAY_RUN, '오늘 LH 수집이 끝나지 않아')),
      CHECK_AT,
    );
    expect(check.ok).toBe(false);
    expect(check.lines[0]).toMatch(/^LH: 오늘 실행 없음/);
    expect(check.lines[1]).toMatch(/^APPLYHOME: 실패\(/);
    expect(check.lines.join('\n')).not.toContain('오늘 LH 수집이 끝나지 않아');

    expect(syncCheckOf(latestOf(runOf('RUNNING'), null), CHECK_AT).lines).toEqual([
      expect.stringMatching(/^LH: 끝나지 않음/),
      expect.stringMatching(/^APPLYHOME: 오늘 실행 없음/),
    ]);
  });

  it('시간 한도로 공고를 넘긴 날은 상태가 정상이어도 알린다 — 날마다 뒤쪽 공고가 밀리지 않게', () => {
    const check = syncCheckOf(
      latestOf(runOf('SUCCEEDED', TODAY_RUN, deferredMessageOf(3)), runOf('SUCCEEDED')),
      CHECK_AT,
    );
    expect(check.ok).toBe(false);
    expect(check.lines[0]).toMatch(/^LH: 시간 한도로 넘긴 공고 있음/);
    expect(
      syncCheckOf(latestOf(runOf('PARTIAL', TODAY_RUN, '목록 조합 1개 실패'), runOf('SUCCEEDED')), CHECK_AT).ok,
    ).toBe(true);
  });
});
