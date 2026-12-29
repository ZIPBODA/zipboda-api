import { Transform, Type } from 'class-transformer';
import { Equals, IsBoolean, IsDefined, IsObject, IsString, Length, ValidateNested } from 'class-validator';
import { NAME_MAX_LENGTH, OPAQUE_TOKEN_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '../constants.js';
import { MemberEmail, MobilePhone, NewPassword, trimmed } from './input-rules.js';

/** 필수 3종은 true여야 가입한다(ERD §5 규칙 26), 마케팅은 받은 값 그대로 남긴다 */
export class SignupAgreements {
  @Equals(true)
  age14: boolean;

  @Equals(true)
  terms: boolean;

  @Equals(true)
  privacy: boolean;

  @IsBoolean()
  marketing: boolean;
}

/** API-001 회원가입 */
export class SignupRequest {
  @Transform(trimmed)
  @IsString()
  @Length(1, NAME_MAX_LENGTH)
  name: string;

  @MemberEmail()
  email: string;

  @NewPassword()
  password: string;

  @MobilePhone()
  phone: string;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => SignupAgreements)
  agreements: SignupAgreements;
}

/** API-002 이메일 로그인 */
export class LoginRequest {
  @MemberEmail()
  email: string;

  @IsString()
  @Length(1, PASSWORD_MAX_LENGTH)
  password: string;
}

/** API-005 토큰 재발급 */
export class TokenRefreshRequest {
  @IsString()
  @Length(1, OPAQUE_TOKEN_MAX_LENGTH)
  refreshToken: string;
}

/** 비밀번호 재설정 링크 요청(정의서 미등록 — 계약 차이 §3) */
export class PasswordResetLinkRequest {
  @MemberEmail()
  email: string;
}

/** API-006 비밀번호 재설정 — 메일 링크의 토큰과 새 비밀번호 */
export class PasswordResetRequest {
  @IsString()
  @Length(1, OPAQUE_TOKEN_MAX_LENGTH)
  token: string;

  @NewPassword()
  newPassword: string;
}
