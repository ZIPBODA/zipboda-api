import { Transform, type TransformFnParams } from 'class-transformer';
import { ArrayUnique, IsArray, IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { BIO_MAX_LENGTH, MOBILE_PHONE_PATTERN, NICKNAME_MAX_LENGTH, PROFILE_INTERESTS } from '../constants.js';
import { phoneDigits, trimmed } from './input-rules.js';

/**
 * 빈 칸이나 null로 보낸 휴대폰은 지금 번호를 그대로 둔다 — 번호가 없는 회원(카카오 가입)은 조회(API-090)가 null을 주고 web 폼은
 * 빈 칸을 보낸다. null을 그대로 두면 선택 검사를 건너뛰고 서비스까지 가 500이 된다
 */
const phoneOrUnchanged = (params: TransformFnParams): unknown => {
  if (params.value === null) return undefined;
  const digits = phoneDigits(params);
  return digits === '' ? undefined : digits;
};

/** 조회가 비운 자기소개를 null로 주어, 그대로 돌려보낸 null은 빈 칸(지운 채로 둠)과 같다 */
const bioOrEmpty = (params: TransformFnParams): unknown => (params.value === null ? '' : trimmed(params));

/** API-091 프로필 수정 — web 프로필 수정 화면의 칸 전부를 받는다(이메일은 바꾸지 않는다) */
export class ProfileUpdateRequest {
  @Transform(trimmed)
  @IsString()
  @Length(1, NICKNAME_MAX_LENGTH)
  nickname: string;

  @Transform(phoneOrUnchanged)
  @IsOptional()
  @IsString()
  @Matches(MOBILE_PHONE_PATTERN)
  phone?: string;

  @Transform(bioOrEmpty)
  @IsString()
  @MaxLength(BIO_MAX_LENGTH)
  bio: string;

  @IsArray()
  @ArrayUnique()
  @IsIn(PROFILE_INTERESTS, { each: true })
  interests: string[];
}
