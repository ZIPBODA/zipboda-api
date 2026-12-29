import { isUserRole, type UserRole } from '@/common/constants/interface-codes.js';
import type { AuthUserResponse } from '../dto/auth.response.js';
import type { ProfileResponse } from '../dto/profile.response.js';

interface UserFields {
  id: string;
  email: string | null;
  nickname: string | null;
  avatarUrl: string | null;
}

interface ProfileFields extends Omit<UserFields, 'id'> {
  bio: string | null;
  interests: string[];
  phoneVerifiedAt: Date | null;
}

export const rolesOf = (user: { roles: { role: string }[] }): UserRole[] =>
  user.roles.map(({ role }) => role).filter(isUserRole);

/** 이름·휴대폰은 암호문이라 복호화한 값을 따로 받는다 — 암호화 키를 매퍼가 알지 않게 */
export const toAuthUserResponse = (user: UserFields, name: string | null): AuthUserResponse => ({
  id: user.id,
  email: user.email,
  name,
  nickname: user.nickname,
  avatarUrl: user.avatarUrl,
});

export const toProfileResponse = (
  user: ProfileFields,
  decrypted: { name: string | null; phone: string | null },
): ProfileResponse => ({
  name: decrypted.name,
  email: user.email,
  phone: decrypted.phone,
  verified: user.phoneVerifiedAt !== null,
  nickname: user.nickname,
  bio: user.bio,
  interests: user.interests,
  avatarUrl: user.avatarUrl,
});
