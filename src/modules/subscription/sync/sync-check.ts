import { serviceDateOf } from '@/common/time/service-date.js';
import { NoticeSourceName, SyncStatus } from '../constants.js';
import { isDeferredMessage } from './sync-run-steps.js';

/**
 * 매일 수집 점검(`pnpm sync:check`) — Vercel Cron은 실패해도 알리지 않고 빠진 실행을 다시 돌리지도 않아, 운영 DB의 실행 이력으로
 * 오늘 수집이 끝났는지 본다. 공고 일부 실패(PARTIAL)는 평소 상태(원천이 처리 실패를 주는 공고가 늘 있다)라 알리지 않는다.
 * 결과는 공개 저장소의 Actions 로그에 찍혀, 다른 환경이 남긴 오류 원문(error_message)은 싣지 않고 정해진 문구만 쓴다
 */

export const CHECKED_SOURCES = [NoticeSourceName.LH, NoticeSourceName.APPLYHOME] as const;

export interface CheckedRun {
  status: string;
  startedAt: Date;
  errorMessage: string | null;
}

export interface SyncCheck {
  ok: boolean;
  lines: string[];
}

const problemOf = (run: CheckedRun | null, today: string): string | null => {
  if (run === null || serviceDateOf(run.startedAt) !== today) {
    return '오늘 실행 없음(예약이 빠졌거나 경로가 닫힘 — Vercel 로그 확인)';
  }
  if (run.status === SyncStatus.RUNNING) return '끝나지 않음(함수가 끊겼을 수 있음 — Vercel 로그 확인)';
  if (run.status === SyncStatus.FAILED) return '실패(까닭은 운영 DB sync_runs.error_message·Vercel 로그 확인)';
  // 하루 물량이 시간 한도를 넘기 시작하면 목록 뒤쪽 공고가 날마다 밀리므로, 넘긴 날은 알려 수동 수집으로 마저 받게 한다
  if (isDeferredMessage(run.errorMessage)) return '시간 한도로 넘긴 공고 있음(수동 수집 manual-sync로 마저 받기)';
  return null;
};

export const syncCheckOf = (latestBySource: ReadonlyMap<NoticeSourceName, CheckedRun | null>, now: Date): SyncCheck => {
  const today = serviceDateOf(now);
  const checks = CHECKED_SOURCES.map((source) => {
    const run = latestBySource.get(source) ?? null;
    return { source, problem: problemOf(run, today), status: run?.status };
  });
  return {
    ok: checks.every(({ problem }) => problem === null),
    lines: checks.map(({ source, problem, status }) => `${source}: ${problem ?? `정상(${status})`}`),
  };
};
