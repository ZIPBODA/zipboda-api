import { highestRoleOf } from '@/common/constants/interface-codes.js';
import type { ClientMeta } from '@/common/decorators/client-meta.decorator.js';
import type { AuditEntry } from '@/modules/audit/audit-log.service.js';
import { AuditTarget, type AuditAction } from '@/modules/audit/constants.js';
import type { UserWithRoles } from './auth.repository.js';
import { rolesOf } from './mappers/auth-user.mapper.js';

/** 회원을 모르면(없는 이메일) 행동한 사람도 대상도 비운다 — 입력한 이메일은 남기지 않는다(ERD §4.19) */
export const auditEntryOf = (action: AuditAction, user: UserWithRoles | null, client: ClientMeta): AuditEntry => ({
  action,
  actorUserId: user?.id ?? null,
  actorRole: user ? highestRoleOf(rolesOf(user)) : null,
  target: user ? { type: AuditTarget.USER, id: user.id } : undefined,
  client,
});
