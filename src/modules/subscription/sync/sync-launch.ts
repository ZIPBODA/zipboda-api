import type { PrismaClient } from '@/database/generated/client.js';
import { serviceDateOf } from '@/common/time/service-date.js';
import { KakaoGeocoder } from './geocode/kakao-geocoder.js';
import { NoticeWriter } from './notice-writer.js';
import { SyncRunRecorder } from './sync-run-recorder.js';
import type { SyncDependencies, SyncSummary } from './sync-run-steps.js';

/** 예비입주자 모집 등은 게시 뒤 몇 달씩 접수해, 처음 실행이 접수 중인 공고를 빠뜨리지 않게 1년 전 달 초부터 본다 */
const DEFAULT_LOOKBACK_YEARS = 1;

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

/** 공고 게시일 범위 YYYYMMDD — 날짜는 서버 시간대와 상관없이 한국 날짜로 센다 */
export const defaultSyncRangeOf = (now: Date): { from: string; to: string } => {
  const [year, month, day] = serviceDateOf(now).split('-');
  return { from: `${Number(year) - DEFAULT_LOOKBACK_YEARS}${month}01`, to: `${year}${month}${day}` };
};

export const createSyncDependencies = (
  prisma: PrismaClient,
  kakaoKey: string | undefined,
  log: (message: string) => void,
  fetchFn?: FetchFn,
): SyncDependencies => ({
  prisma,
  writer: new NoticeWriter(prisma),
  recorder: new SyncRunRecorder(prisma),
  geocoder: kakaoKey ? new KakaoGeocoder(kakaoKey, fetchFn) : null,
  now: () => new Date(),
  log,
});

export const summaryLinesOf = (summary: SyncSummary): string[] => [
  `결과 ${summary.status} (실행 ${summary.runId})`,
  `목록 ${summary.listed}건 · 받음 ${summary.fetched}건 · 바뀌지 않아 건너뜀 ${summary.skipped}건 · 시간 한도로 다음 실행에 넘김 ${summary.deferred}건`,
  `새 공고 ${summary.created}건 · 갱신 ${summary.updated}건 · 다른 공고에 참조로 이음 ${summary.referenced}건`,
  `수집 범위 밖 ${summary.excluded}건 · 분류표에 없음 ${summary.unclassified}건 · 실패 ${summary.failed}건 · 경고 ${summary.warnings}건`,
  `좌표 ${summary.geocoded}건 · 주소로 못 찾음 ${summary.notFound}건${summary.geocodeStopped === null ? '' : ` · 좌표 찾기 멈춤(${summary.geocodeStopped})`}`,
  `단지 사진 주소 바꿈 ${summary.imagesResolved}건`,
];
