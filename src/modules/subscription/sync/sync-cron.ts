import { createHash, timingSafeEqual } from 'node:crypto';
import { serviceDateOf } from '@/common/time/service-date.js';
import { CRON_SYNC_TIME_BUDGET_MS, SyncStatus, SyncTrigger } from '../constants.js';
import { defaultSyncRangeOf } from './sync-launch.js';
import type { SyncOptions } from './sync-run-steps.js';

/** 매일 예약 수집(Vercel Cron) 경로의 규칙 */

/** Vercel이 CRON_SECRET을 `Bearer <값>`으로 실어 부른다. 짧은 비밀값은 맞혀질 수 있어 등록돼 있어도 열지 않는다 */
const MIN_CRON_SECRET_LENGTH = 32;
const BEARER_PREFIX = 'Bearer ';

const digestOf = (value: string): Buffer => createHash('sha256').update(value).digest();

/** 등록한 값 끝에 줄바꿈이 붙어도 맞게 자른다(Node는 요청 헤더 값의 앞뒤 공백을 잘라 온다) */
export const cronAuthorized = (expected: string | undefined, authorization: string | undefined): boolean => {
  const secret = expected?.trim();
  return (
    secret !== undefined &&
    secret.length >= MIN_CRON_SECRET_LENGTH &&
    authorization !== undefined &&
    timingSafeEqual(digestOf(`${BEARER_PREFIX}${secret}`), digestOf(authorization))
  );
};

export interface LatestRun {
  status: string;
  startedAt: Date;
}

/**
 * 청약홈은 오늘(한국 날짜) LH 수집이 끝났고 전부 실패하지 않았을 때만 돈다. 청약홈이 먼저 만든 공고는 LH가 나중에 넘겨받아도
 * 청약홈 단지가 칸 없이 남아 관리자가 별칭을 옮겨야 한다(ERD §5 규칙 19). 공고 일부 실패(PARTIAL)는 평소 상태라 막지 않는다
 */
export const lhReadyForApplyhome = (latestLh: LatestRun | null, now: Date): boolean =>
  latestLh !== null &&
  serviceDateOf(latestLh.startedAt) === serviceDateOf(now) &&
  (latestLh.status === SyncStatus.SUCCEEDED || latestLh.status === SyncStatus.PARTIAL);

export const cronSyncOptionsOf = (now: Date): SyncOptions => ({
  trigger: SyncTrigger.SCHEDULE,
  ...defaultSyncRangeOf(now),
  full: false,
  timeBudgetMs: CRON_SYNC_TIME_BUDGET_MS,
});

/** 예약 실행 마감으로 끊긴 요청 — 실패 기록에 원인 이름으로 남아(네트워크 오류와 갈린다) 끊긴 까닭이 보인다 */
export class CronDeadlineError extends Error {
  constructor() {
    super('예약 실행 마감');
    this.name = 'CronDeadline';
  }
}

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

/** 요청마다의 시간 초과에 실행 마감을 더한다 — 마감 뒤에는 하던 요청도, 새 요청도 바로 끊긴다 */
export const fetchUntil =
  (deadline: AbortSignal, fetchFn: FetchFn = (url, init) => fetch(url, init)): FetchFn =>
  (url, init) =>
    fetchFn(url, { ...init, signal: AbortSignal.any([init.signal, deadline]) });

export const APPLYHOME_WAITS_FOR_LH =
  '오늘 LH 수집이 끝나지 않아(실행 없음·실패·진행 중) 청약홈을 돌리지 않았다 — 청약홈이 먼저 만들면 단지가 칸 없이 남는다(ERD §5 규칙 19)';
export const SERVICE_KEY_MISSING = 'DATA_GO_KR_SERVICE_KEY가 없어 수집하지 못한다';
export const KAKAO_KEY_MISSING = 'KAKAO_REST_API_KEY가 없어 단지 좌표를 채우지 않는다 — 새 단지가 지도에 나오지 않는다';
