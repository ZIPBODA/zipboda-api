import { applyDecorators } from '@nestjs/common';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import {
  EMAIL_MAX_LENGTH,
  MOBILE_PHONE_PATTERN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
} from '../constants.js';

export const trimmed = ({ value }: TransformFnParams): unknown => {
  const raw: unknown = value;
  return typeof raw === 'string' ? raw.trim() : raw;
};

/** 이메일은 공백을 버리고 소문자로 저장·비교한다(ERD §5 규칙 20, DB CHECK) */
const normalizedEmail = ({ value }: TransformFnParams): unknown => {
  const raw: unknown = value;
  return typeof raw === 'string' ? raw.trim().toLowerCase() : raw;
};

/** web 입력은 '010-1234-5678'처럼 올 수 있다 — 숫자만 남겨 저장한다 */
export const phoneDigits = ({ value }: TransformFnParams): unknown => {
  const raw: unknown = value;
  return typeof raw === 'string' ? raw.replace(/[\s-]/g, '') : raw;
};

export const MemberEmail = () => applyDecorators(Transform(normalizedEmail), IsEmail(), MaxLength(EMAIL_MAX_LENGTH));

export const MobilePhone = () => applyDecorators(Transform(phoneDigits), IsString(), Matches(MOBILE_PHONE_PATTERN));

/** 새로 정하는 비밀번호(가입·재설정). 로그인에는 걸지 않는다 — 로그인에서 규칙을 알려 주지 않게 */
export const NewPassword = () =>
  applyDecorators(
    IsString(),
    Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH),
    Matches(PASSWORD_RULES.LETTER),
    Matches(PASSWORD_RULES.DIGIT),
    Matches(PASSWORD_RULES.SYMBOL),
  );
