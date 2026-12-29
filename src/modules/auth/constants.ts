const MINUTE_MS = 60 * 1000;

/** 연속으로 틀리면 잠그는 횟수와 시간(ERD §5 규칙 22, 정의서 API-002 '실패 5회 시 계정 잠금') */
export const LOGIN_LOCK_THRESHOLD = 5;
export const LOGIN_LOCK_DURATION_MS = 30 * MINUTE_MS;

export const DUMMY_PASSWORD_BYTES = 16;

/** 발급하는 refresh·재설정 토큰은 32바이트를 base64url로 쓴 43자다. 그보다 훨씬 긴 값은 해시하지 않고 막는다 */
export const OPAQUE_TOKEN_MAX_LENGTH = 128;

/** 비밀번호 재설정 링크(ERD §5 규칙 25) — 30분 동안 쓸 수 있고, 1분 안에는 다시 보내지 않으며 1시간에 다섯 번까지 보낸다 */
export const PASSWORD_RESET_TOKEN_TTL_MINUTES = 30;
export const PASSWORD_RESET_TOKEN_TTL_MS = PASSWORD_RESET_TOKEN_TTL_MINUTES * MINUTE_MS;
export const PASSWORD_RESET_RESEND_INTERVAL_MS = MINUTE_MS;
export const PASSWORD_RESET_WINDOW_MS = 60 * MINUTE_MS;
export const PASSWORD_RESET_LIMIT_PER_WINDOW = 5;
/** web 비밀번호 재설정 화면(AUTH-04) 경로 */
export const PASSWORD_RESET_PAGE_PATH = '/password/reset';
export const PASSWORD_RESET_MAIL_SUBJECT = '[집보다] 비밀번호 재설정 안내';
/** 회원마다 재설정 요청을 차례로 처리하는 잠금 키의 앞부분 — 동시에 와도 횟수 제한을 지키게 */
export const PASSWORD_RESET_LOCK_PREFIX = 'password-reset:';
export const MAIL_SEND_FAILED = '메일을 보내지 못했다';

/** 프로필 수정 감사 로그에 남기는 바뀐 항목 이름 — 값은 남기지 않는다(ERD §4.19) */
export const ProfileField = { NICKNAME: 'nickname', BIO: 'bio', INTERESTS: 'interests', PHONE: 'phone' } as const;

export const PASSWORD_MIN_LENGTH = 8;
/** ERD 규칙 20이 더한 상한 — 아주 긴 입력으로 해시 계산을 오래 붙잡지 못하게 */
export const PASSWORD_MAX_LENGTH = 64;
/** 영문·숫자·특수문자를 모두 담는다(REQ-GU-007). 특수문자는 영문 자판의 기호다 */
export const PASSWORD_RULES = {
  LETTER: /[A-Za-z]/,
  DIGIT: /\d/,
  SYMBOL: /[!-/:-@[-`{-~]/,
} as const;

export const NAME_MAX_LENGTH = 50;
export const EMAIL_MAX_LENGTH = 254;
/** 휴대폰 번호(숫자만) — 010·011·016~019로 시작하는 10~11자리 */
export const MOBILE_PHONE_PATTERN = /^01[016789]\d{7,8}$/;

/** web 가입 화면의 약관 4종(ERD §4.17) */
export const TermsType = {
  AGE14: 'AGE14',
  TERMS: 'TERMS',
  PRIVACY: 'PRIVACY',
  MARKETING: 'MARKETING',
} as const;
export type TermsType = (typeof TermsType)[keyof typeof TermsType];

/** 프로필(ERD §5 규칙 27). 관심 분야는 web 프로필 수정 화면의 선택지와 같다 */
export const NICKNAME_MAX_LENGTH = 20;
export const BIO_MAX_LENGTH = 300;
export const PROFILE_INTERESTS = ['인테리어', '청약', '가구', '리뷰', 'Q&A'] as const;

/** 동의 경로(ERD §4.18). 카카오 가입은 S1-d에서 더한다 */
export const AgreementChannel = { EMAIL_SIGNUP: 'EMAIL_SIGNUP' } as const;
export type AgreementChannel = (typeof AgreementChannel)[keyof typeof AgreementChannel];
