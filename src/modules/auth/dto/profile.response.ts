/** API-090·091. 본인에게만 주므로 이름·휴대폰은 복호화한 원문이다 */
export interface ProfileResponse {
  name: string | null;
  email: string | null;
  phone: string | null;
  /** 휴대폰 인증 여부 — 인증 화면이 없어 지금은 늘 false(ERD §2.2 S1-2) */
  verified: boolean;
  nickname: string | null;
  bio: string | null;
  interests: string[];
  avatarUrl: string | null;
}
