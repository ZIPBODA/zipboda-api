import { Controller, Get, Headers } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppException } from '@/common/errors/app.exception.js';
import type { Env } from '@/config/env.schema.js';
import { type CronSyncReport, SyncCronService } from './sync-cron.service.js';
import { cronAuthorized } from './sync/sync-cron.js';

/** 매일 예약 수집 — Vercel Cron만 부른다(vercel.json). 예약은 시간대 안의 아무 때나 돌아, LH가 끝난 뒤 돌도록 청약홈은 한 시간대를 띄운다 */
@Controller('internal/cron')
export class SyncCronController {
  constructor(
    private readonly cron: SyncCronService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get('sync-lh')
  syncLh(@Headers('authorization') authorization: string | undefined): Promise<CronSyncReport> {
    this.assertFromCron(authorization);
    return this.cron.runLh();
  }

  @Get('sync-applyhome')
  syncApplyhome(@Headers('authorization') authorization: string | undefined): Promise<CronSyncReport> {
    this.assertFromCron(authorization);
    return this.cron.runApplyhome();
  }

  private assertFromCron(authorization: string | undefined): void {
    if (!cronAuthorized(this.config.get('CRON_SECRET', { infer: true }), authorization)) {
      throw new AppException('UNAUTHORIZED');
    }
  }
}
