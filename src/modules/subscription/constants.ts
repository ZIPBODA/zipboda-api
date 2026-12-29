/** 공고 식별자 길이 상한. 기관 공고번호가 들어와도 넉넉한 길이로, 비정상적으로 긴 경로는 검증에서 막는다 */
export const SUBSCRIPTION_ID_MAX_LENGTH = 100;
/** 평면도 식별자 길이 상한. 시드 도면 id(단지-층-호)보다 넉넉하게 두고, 비정상적으로 긴 경로는 검증에서 막는다 */
export const FLOORPLAN_ID_MAX_LENGTH = 100;

/**
 * 공고×단지 칸이 단지를 정한 방법이자 단지 별칭이 생긴 방법(ERD §5 규칙 8). 마이그레이션 CHECK와 같은 값이다.
 * ADDRESS = 주소가 같아 이음, NAME = 이름으로만 이음, MANUAL = 관리자·시드가 확인함
 */
export const ComplexMatch = { ADDRESS: 'ADDRESS', NAME: 'NAME', MANUAL: 'MANUAL' } as const;
export type ComplexMatch = (typeof ComplexMatch)[keyof typeof ComplexMatch];

/** 한 단지에 여러 칸이 모일 때 남길 연결 — 확인된 연결일수록 크다(평면도 노출이 갈린다) */
export const COMPLEX_MATCH_STRENGTH: Readonly<Record<ComplexMatch, number>> = {
  [ComplexMatch.NAME]: 0,
  [ComplexMatch.ADDRESS]: 1,
  [ComplexMatch.MANUAL]: 2,
};

/** 이름으로만 이은 단지는 같은 이름의 다른 건물일 수 있어 평면도를 보여 주지 않는다 */
export const FLOORPLAN_VISIBLE_MATCHES: readonly string[] = [ComplexMatch.ADDRESS, ComplexMatch.MANUAL];

/** 단지 좌표를 얻은 결과. 마이그레이션 CHECK와 같은 값이다 */
export const GeocodeStatus = { OK: 'OK', NOT_FOUND: 'NOT_FOUND', NO_ADDRESS: 'NO_ADDRESS', MANUAL: 'MANUAL' } as const;

/** 공고를 만든 경로 — 수집(SYNC)이나 관리자 등록(MANUAL). 마이그레이션 CHECK와 같은 값이다 */
export const NoticeOrigin = { SYNC: 'SYNC', MANUAL: 'MANUAL' } as const;

/** 공고 수집 분류(ERD §5 규칙 14). 마이그레이션 CHECK와 같은 값이다 */
export const SupplyCategory = { SALE: 'SALE', PUBLIC_RENTAL: 'PUBLIC_RENTAL', PURCHASE_RENTAL: 'PURCHASE_RENTAL' } as const;
export type SupplyCategory = (typeof SupplyCategory)[keyof typeof SupplyCategory];

/** 칸의 종류·대상별 일정(ERD §4.6). 마이그레이션 CHECK와 같은 값이다 */
export const ScheduleKind = {
  APPLY: 'APPLY',
  DOC_TARGET: 'DOC_TARGET',
  DOC_SUBMIT: 'DOC_SUBMIT',
  VIEWING: 'VIEWING',
  WINNER: 'WINNER',
  WINNER_DOC: 'WINNER_DOC',
  CONTRACT: 'CONTRACT',
} as const;
export type ScheduleKind = (typeof ScheduleKind)[keyof typeof ScheduleKind];

/** 동기화에서 문제가 난 단계(ERD §4.10). 마이그레이션 CHECK와 같은 값이다 */
export const SyncStage = {
  FETCH: 'FETCH',
  NORMALIZE: 'NORMALIZE',
  MATCH: 'MATCH',
  GEOCODE: 'GEOCODE',
  SAVE: 'SAVE',
} as const;
export type SyncStage = (typeof SyncStage)[keyof typeof SyncStage];

/** 동기화를 시작한 경로·실행 결과·실패 수준(ERD §4.9·4.10). 마이그레이션 CHECK와 같은 값이다 */
export const SyncTrigger = { SCHEDULE: 'SCHEDULE', MANUAL: 'MANUAL', CLI: 'CLI' } as const;
export type SyncTrigger = (typeof SyncTrigger)[keyof typeof SyncTrigger];
export const SyncStatus = { RUNNING: 'RUNNING', SUCCEEDED: 'SUCCEEDED', PARTIAL: 'PARTIAL', FAILED: 'FAILED' } as const;
export type SyncStatus = (typeof SyncStatus)[keyof typeof SyncStatus];
export const SyncLevel = { ERROR: 'ERROR', WARNING: 'WARNING' } as const;
export type SyncLevel = (typeof SyncLevel)[keyof typeof SyncLevel];

/** 이보다 오래 RUNNING인 실행은 비정상 종료로 보고 다음 실행이 FAILED로 정리한다 — 첫 수집(약 2천 번 호출)도 이 안에 끝난다 */
export const STALE_SYNC_RUN_MS = 3 * 60 * 60 * 1000;

/**
 * 실행이 이 시간을 넘기면 남은 공고·단지는 다음 실행에 넘긴다. 오래 남은 RUNNING을 정리하는 기준(STALE_SYNC_RUN_MS, 3시간)보다
 * 짧아야 살아 있는 실행이 다음 실행에 정리되지 않는다(요청 하나가 60초까지 걸려 API가 느리면 몇 시간이 될 수 있다)
 */
export const SYNC_RUN_TIME_BUDGET_MS = 2 * 60 * 60 * 1000;

/** 매일 예약 수집(Vercel Cron)의 시간 한도 — 함수 한 번이 300초를 넘으면 끊겨, 이 뒤로 남은 공고·단지는 다음 날 이어 받는다 */
export const CRON_SYNC_TIME_BUDGET_MS = 3 * 60 * 1000;

/**
 * 예약 실행의 원천 요청 마감 — 시간 한도는 새 공고를 시작하지 않을 뿐이고 목록 단계는 보지도 않으며, LH 요청 하나는 재시도까지
 * 1분 반 가까이 걸린다. 그래서 이때 하던 요청까지 끊어 실패로 남기고 실행을 닫는다. 남은 1분은 기록과 청약홈 429 대기 몫이다
 */
export const CRON_SYNC_DEADLINE_MS = 4 * 60 * 1000;

/** 예약 실행은 함수가 300초를 넘길 수 없어 이보다 오래 RUNNING이면 끊긴 것이다 — 아침 점검 메일 뒤 바로 수동으로 다시 돌릴 수 있게 */
export const STALE_SCHEDULED_RUN_MS = 10 * 60 * 1000;

/**
 * 원천 API는 하루 호출 한도가 있어 바뀌지 않은 공고는 다시 부르지 않는다. 목록 행이 같아도 접수·계약이 끝나지 않은 공고는
 * 일정·세대·신청 인원이 바뀔 수 있어 이 시간이 지나면 다시 부른다 — 하루 한 번 도는 예약 수집이 매번 다시 받고, 낮에 수동으로
 * 돌렸거나 예약 실행이 몇 시간 늦어져도 다음 날 수집이 건너뛰지 않게
 */
export const SYNC_REFRESH_ACTIVE_MS = 12 * 60 * 60 * 1000;

/** 한 실행에서 좌표를 얻는 단지 수 상한 — 첫 수집 뒤 쌓인 단지는 다음 실행이 이어서 한다 */
export const GEOCODE_BATCH_SIZE = 2_000;

/** 신혼희망타운 공고 — 같은 날·같은 블록의 공공분양과 따로 올라와 원천 간 같은 공고를 가를 때 본다(ERD §5 규칙 19) */
export const NEWLYWED_TITLE = /신혼희망/;

/** 공고 원천. 마이그레이션 CHECK와 같은 값이다 */
export const NoticeSourceName = {
  LH: 'LH',
  APPLYHOME: 'APPLYHOME',
  IH: 'IH',
  SH_RSS: 'SH_RSS',
  GH_FILE: 'GH_FILE',
} as const;
export type NoticeSourceName = (typeof NoticeSourceName)[keyof typeof NoticeSourceName];

/**
 * 공고 값을 정하는 원천의 순위(ERD §5 규칙 12) — 작을수록 앞선다. 기관 원천이 청약홈보다 앞서고,
 * 같은 순위끼리는 정정 표시가 많은(나중) 공고가 앞선다(규칙 7)
 */
export const PRIMARY_SOURCE_RANK: Readonly<Record<NoticeSourceName, number>> = {
  [NoticeSourceName.LH]: 0,
  [NoticeSourceName.IH]: 0,
  [NoticeSourceName.SH_RSS]: 0,
  [NoticeSourceName.GH_FILE]: 0,
  [NoticeSourceName.APPLYHOME]: 1,
};

/**
 * ITF-014 전용면적 구간. 면적은 값이 아니라 구간으로 고른다(web 목록 필터와 같은 구간).
 * 매입임대의 전용면적은 14.6475㎡처럼 소수점이 붙어 값 일치로는 맞출 수 없다. 경계는 왼쪽만 포함한다(min ≤ 면적 < max)
 */
export const SIZE_RANGES = [
  { value: '0-15', min: 0, max: 15 },
  { value: '15-20', min: 15, max: 20 },
  { value: '20-25', min: 20, max: 25 },
  { value: '25-30', min: 25, max: 30 },
  { value: '30-', min: 30, max: null },
] as const satisfies readonly { value: string; min: number; max: number | null }[];

export type SizeRange = (typeof SIZE_RANGES)[number];
export const SIZE_RANGE_VALUES: readonly string[] = SIZE_RANGES.map((range) => range.value);

/** ITF-015 청약 정렬. 다른 목록이 쓰는 공통 정렬(ITF-010)과 값이 다르다 */
export const SUBSCRIPTION_SORTS = ['DEADLINE', 'COMPETITION', 'HOUSEHOLDS'] as const;
export type SubscriptionSort = (typeof SUBSCRIPTION_SORTS)[number];
export const DEFAULT_SUBSCRIPTION_SORT: SubscriptionSort = 'DEADLINE';

/** 마감 임박순에서 상태 묶음의 순서. 목록 SQL(ORDER_BY.DEADLINE)과 검색 순위(compareDeadline)가 함께 쓴다 */
export const DEADLINE_GROUP = { OPEN: 0, UPCOMING: 1, CLOSED: 2, OTHER: 3 } as const;

export const DEFAULT_PAGE_SIZE = 20;
/** web 지도 첫 화면은 목록 데이터로 핀까지 그려 한 번에 많이 받는다. 그보다 많으면 페이지를 나눠 받게 한다 */
export const MAX_PAGE_SIZE = 100;
/** 페이지 번호 상한. 이보다 뒤에는 담을 공고가 없고, 지나치게 큰 수는 응답의 page가 지수 표기(1e+23)로 망가진다 */
export const MAX_PAGE = 10_000;

export const KEYWORD_MAX_LENGTH = 100;

/** 지도 영역 쿼리 "남,서,북,동" — 숫자 네 개를 쉼표로 잇는다 */
export const BOUNDS_PATTERN = /^-?\d+(\.\d+)?(,-?\d+(\.\d+)?){3}$/;
export const MAX_LATITUDE = 90;
export const MAX_LONGITUDE = 180;
