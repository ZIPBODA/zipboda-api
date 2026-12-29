import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ClientMeta } from '@/common/decorators/client-meta.decorator.js';
import { AppException } from '@/common/errors/app.exception.js';
import { MailSender, type OutgoingMail } from '@/common/mail/mail-sender.js';
import { Clock } from '@/common/time/clock.js';
import type { Env } from '@/config/env.schema.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogService } from '@/modules/audit/audit-log.service.js';
import { AuditAction } from '@/modules/audit/constants.js';
import { auditEntryOf } from './auth-audit.js';
import { AuthRepository } from './auth.repository.js';
import {
  MAIL_SEND_FAILED,
  PASSWORD_RESET_LIMIT_PER_WINDOW,
  PASSWORD_RESET_RESEND_INTERVAL_MS,
  PASSWORD_RESET_TOKEN_TTL_MS,
  PASSWORD_RESET_WINDOW_MS,
} from './constants.js';
import type { PasswordResetLinkRequest, PasswordResetRequest } from './dto/auth.request.js';
import { hashOpaqueToken, newOpaqueToken } from './opaque-token.js';
import { passwordResetMailOf, passwordResetUrlOf } from './password-reset-mail.js';
import { hashPassword } from './password.js';

/** 이메일 링크로 비밀번호를 다시 정한다(ERD §2.2 S1-5·§5 규칙 25) */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);
  private readonly webBaseUrl: string;

  constructor(
    private readonly repository: AuthRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
    private readonly mail: MailSender,
    private readonly clock: Clock,
    config: ConfigService<Env, true>,
  ) {
    this.webBaseUrl = config.get('WEB_BASE_URL', { infer: true });
  }

  /**
   * 회원이 없거나, 비밀번호가 없거나(카카오 전용), 횟수를 넘겼어도 같은 성공 응답을 준다 — 횟수 초과만 다른 응답을 주면 비밀번호가
   * 있는 회원인지가 드러난다. 1분 안에 다시 오거나 1시간에 다섯 번을 보냈으면 보내지 않는다
   */
  async requestLink(request: PasswordResetLinkRequest, client: ClientMeta): Promise<null> {
    const now = this.clock.now();
    const user = await this.repository.findUserByEmail(request.email);
    if (user?.passwordHash && user.email) {
      const link = await this.issueLinkWithinLimit(user.id, now);
      if (link)
        await this.sendQuietly(passwordResetMailOf(user.email, passwordResetUrlOf(this.webBaseUrl, link.token)));
    }
    await this.audit.record(auditEntryOf(AuditAction.PASSWORD_RESET_REQUESTED, user, client));
    return null;
  }

  /** 같은 회원의 요청은 잠금으로 차례로 센다 — 동시에 여러 번 와도 1분 1건·1시간 5건을 넘겨 만들지 않는다 */
  private issueLinkWithinLimit(userId: string, now: Date): Promise<{ token: string } | null> {
    return this.prisma.$transaction(async (tx) => {
      await this.repository.lockResetRequests(tx, userId);
      const recent = await this.repository.findResetLinksSince(
        tx,
        userId,
        new Date(now.getTime() - PASSWORD_RESET_WINDOW_MS),
      );
      const [latest] = recent;
      const overLimit = recent.length >= PASSWORD_RESET_LIMIT_PER_WINDOW;
      const tooSoon =
        latest !== undefined && now.getTime() - latest.createdAt.getTime() < PASSWORD_RESET_RESEND_INTERVAL_MS;
      if (overLimit || tooSoon) return null;
      const link = newOpaqueToken();
      await this.repository.createResetLink(tx, {
        userId,
        tokenHash: link.tokenHash,
        expiresAt: new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS),
        createdAt: now,
      });
      return link;
    });
  }

  /** 발송이 실패해도 회원만 다른 응답을 받으면 가입 여부가 드러나, 같은 성공 응답을 주고 로그에는 제목만 남긴다(받는 사람·링크 없이) */
  private async sendQuietly(mail: OutgoingMail): Promise<void> {
    try {
      await this.mail.send(mail);
    } catch (error) {
      this.logger.error(`${MAIL_SEND_FAILED}(${error instanceof Error ? error.name : 'unknown'}): ${mail.subject}`);
    }
  }

  /** API-006. 링크는 한 번만 — 없거나 쓴·만료된 링크는 ERR-005. 바꾸면 모든 기기의 refresh가 폐기된다(access는 만료까지 남는다) */
  async reset(request: PasswordResetRequest, client: ClientMeta): Promise<null> {
    const now = this.clock.now();
    const link = await this.repository.findResetLink(hashOpaqueToken(request.token));
    if (!link || link.usedAt || link.expiresAt <= now) throw new AppException('VALIDATION_ERROR');

    const passwordHash = await hashPassword(request.newPassword);
    await this.prisma.$transaction(async (tx) => {
      if (!(await this.repository.claimResetLink(tx, link.id, now))) throw new AppException('VALIDATION_ERROR');
      await this.repository.replacePassword(tx, link.userId, passwordHash, now);
      await this.audit.record(auditEntryOf(AuditAction.PASSWORD_RESET, link.user, client), tx);
    });
    return null;
  }
}
