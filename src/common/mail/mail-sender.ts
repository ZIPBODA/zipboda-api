import { Logger } from '@nestjs/common';
import type { Env } from '@/config/env.schema.js';

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
}

/** 메일 발송. 실제 업체는 아직 정하지 않았다 — 붙일 때 이 자리에 구현을 더한다(ERD §2.2 S1-1) */
export abstract class MailSender {
  abstract send(mail: OutgoingMail): Promise<void>;
}

/** 개발용 — 받는 사람과 본문(재설정 링크 포함)을 서버 로그에 남긴다. 링크가 로그에 남아 운영에서는 쓰지 않는다 */
export class LogMailSender extends MailSender {
  private readonly logger = new Logger('개발용 메일');

  send(mail: OutgoingMail): Promise<void> {
    this.logger.log(`받는 사람 ${mail.to} · ${mail.subject}\n${mail.text}`);
    return Promise.resolve();
  }
}

/** 운영에서 발송 업체를 붙이기 전 — 보내지 않고, 링크·받는 사람이 로그에 남지 않게 제목만 경고로 남긴다 */
export class UnconfiguredMailSender extends MailSender {
  private readonly logger = new Logger(UnconfiguredMailSender.name);

  send(mail: OutgoingMail): Promise<void> {
    this.logger.warn(`메일 발송 업체가 없어 보내지 않았다: ${mail.subject}`);
    return Promise.resolve();
  }
}

/**
 * 받는 사람·링크를 로그에 남기는 개발용 발송은 Vercel 밖(VERCEL_ENV 없음)에서 NODE_ENV가 production이 아닐 때만 쓴다. Vercel
 * 실행기에 따라 운영에서도 NODE_ENV가 development일 수 있고 미리보기 배포도 공개 주소라, 판별이 어긋나면 링크를 남기지 않는 쪽으로 닫힌다
 */
export const mailSenderFor = (env: Pick<Env, 'NODE_ENV' | 'VERCEL_ENV'>): MailSender =>
  env.VERCEL_ENV === undefined && env.NODE_ENV !== 'production' ? new LogMailSender() : new UnconfiguredMailSender();
