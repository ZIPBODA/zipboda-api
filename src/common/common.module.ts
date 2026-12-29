import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '@/config/env.schema.js';
import { MailSender, mailSenderFor } from './mail/mail-sender.js';
import { AccessTokenService } from './security/access-token.service.js';
import { PiiCipher } from './security/pii-cipher.js';
import { Clock, SystemClock } from './time/clock.js';

@Global()
@Module({
  providers: [
    { provide: Clock, useClass: SystemClock },
    AccessTokenService,
    {
      provide: PiiCipher,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new PiiCipher(
          Buffer.from(config.get('PII_ENCRYPTION_KEY', { infer: true }), 'base64'),
          Buffer.from(config.get('PII_HASH_KEY', { infer: true }), 'base64'),
        ),
    },
    {
      provide: MailSender,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        mailSenderFor({
          NODE_ENV: config.get('NODE_ENV', { infer: true }),
          VERCEL_ENV: config.get('VERCEL_ENV', { infer: true }),
        }),
    },
  ],
  exports: [Clock, AccessTokenService, PiiCipher, MailSender],
})
export class CommonModule {}
