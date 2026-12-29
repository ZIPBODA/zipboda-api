import { Injectable } from '@nestjs/common';
import type { ClientMeta } from '@/common/decorators/client-meta.decorator.js';
import { AppException } from '@/common/errors/app.exception.js';
import type { AccessTokenClaims } from '@/common/security/access-token.service.js';
import { PiiCipher } from '@/common/security/pii-cipher.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogService } from '@/modules/audit/audit-log.service.js';
import { AuditAction } from '@/modules/audit/constants.js';
import { auditEntryOf } from './auth-audit.js';
import { ProfileField } from './constants.js';
import { AuthRepository, type ProfileChanges, type UserWithRoles } from './auth.repository.js';
import type { ProfileUpdateRequest } from './dto/profile.request.js';
import type { ProfileResponse } from './dto/profile.response.js';
import { toProfileResponse } from './mappers/auth-user.mapper.js';

const sameList = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const changedFieldsOf = (user: UserWithRoles, changes: ProfileChanges): string[] =>
  [
    user.nickname !== changes.nickname ? ProfileField.NICKNAME : null,
    user.bio !== changes.bio ? ProfileField.BIO : null,
    sameList(user.interests, changes.interests) ? null : ProfileField.INTERESTS,
    changes.phone ? ProfileField.PHONE : null,
  ].filter((field) => field !== null);

/** API-090·091 내 프로필(ERD §5 규칙 27) */
@Injectable()
export class ProfileService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
    private readonly cipher: PiiCipher,
  ) {}

  async get(auth: AccessTokenClaims): Promise<ProfileResponse> {
    return this.responseOf(await this.memberOf(auth));
  }

  /** 번호가 바뀌면 휴대폰 인증을 비운다 — 인증은 번호에 붙는다 */
  async update(auth: AccessTokenClaims, request: ProfileUpdateRequest, client: ClientMeta): Promise<ProfileResponse> {
    const user = await this.memberOf(auth);
    const changes: ProfileChanges = {
      nickname: request.nickname,
      bio: request.bio === '' ? null : request.bio,
      interests: request.interests,
      phone: this.phoneChangeOf(user, request.phone),
    };
    const changedFields = changedFieldsOf(user, changes);
    if (changedFields.length === 0) return this.responseOf(user);

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await this.repository.updateProfile(tx, user.id, changes);
      await this.audit.record({ ...auditEntryOf(AuditAction.PROFILE_UPDATED, user, client), changedFields }, tx);
      return saved;
    });
    return this.responseOf(updated);
  }

  private async memberOf(auth: AccessTokenClaims): Promise<UserWithRoles> {
    const user = await this.repository.findUserById(auth.userId);
    if (!user) throw new AppException('UNAUTHORIZED');
    return user;
  }

  private phoneChangeOf(user: UserWithRoles, phone: string | undefined): ProfileChanges['phone'] {
    if (phone === undefined) return undefined;
    const phoneHash = this.cipher.hash(phone);
    if (phoneHash === user.phoneHash) return undefined;
    return { phoneEnc: this.cipher.encrypt(phone), phoneHash };
  }

  private responseOf(user: UserWithRoles): ProfileResponse {
    return toProfileResponse(user, {
      name: user.nameEnc ? this.cipher.decrypt(user.nameEnc) : null,
      phone: user.phoneEnc ? this.cipher.decrypt(user.phoneEnc) : null,
    });
  }
}
