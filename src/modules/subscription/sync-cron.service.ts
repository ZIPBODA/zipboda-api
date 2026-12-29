import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppException } from '@/common/errors/app.exception.js';
import type { Env } from '@/config/env.schema.js';
import { PrismaService } from '@/database/prisma.service.js';
import { CRON_SYNC_DEADLINE_MS, NoticeSourceName, SyncStatus, SyncTrigger } from './constants.js';
import { ApplyhomeApiClient } from './sync/applyhome/applyhome-api.client.js';
import { ApplyhomeSyncRunner } from './sync/applyhome/applyhome-sync-runner.js';
import { LhApiClient } from './sync/lh/lh-api.client.js';
import { LhSyncRunner } from './sync/lh/lh-sync-runner.js';
import {
  APPLYHOME_WAITS_FOR_LH,
  CronDeadlineError,
  cronSyncOptionsOf,
  fetchUntil,
  KAKAO_KEY_MISSING,
  lhReadyForApplyhome,
  SERVICE_KEY_MISSING,
} from './sync/sync-cron.js';
import { createSyncDependencies, summaryLinesOf } from './sync/sync-launch.js';
import { SyncAlreadyRunningError, SyncRunRecorder } from './sync/sync-run-recorder.js';
import type { SyncDependencies, SyncOptions, SyncSummary } from './sync/sync-run-steps.js';

export interface CronSyncReport {
  source: NoticeSourceName;
  status: SyncStatus;
  runId: string;
  lines: string[];
}

type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

type RunnerFactory = (
  deps: SyncDependencies,
  serviceKey: string,
  fetchFn: FetchFn,
) => { run(options: SyncOptions): Promise<SyncSummary> };

/**
 * 매일 예약 수집(Vercel Cron, 싱가포르) — 원천마다 함수 한 번(최대 300초) 안에 돌리고 남은 공고는 다음 날 이어 받는다.
 * 같은 원천은 한 번에 하나만 돌아(실행 이력의 부분 UNIQUE), 앞의 실행이 도는 중에 Cron이 같은 예약을 다시 부르면 뒤의 것은 409다
 */
@Injectable()
export class SyncCronService {
  private readonly logger = new Logger(SyncCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  runLh(): Promise<CronSyncReport> {
    return this.whileNotRunning(() =>
      this.run(
        NoticeSourceName.LH,
        (deps, serviceKey, fetchFn) => new LhSyncRunner({ ...deps, lh: new LhApiClient(serviceKey, fetchFn) }),
      ),
    );
  }

  runApplyhome(): Promise<CronSyncReport> {
    return this.whileNotRunning(async () => {
      const latestLh = await this.prisma.syncRun.findFirst({
        where: { source: NoticeSourceName.LH },
        orderBy: { startedAt: 'desc' },
        select: { status: true, startedAt: true },
      });
      if (!lhReadyForApplyhome(latestLh, new Date())) return this.skipApplyhome();
      return this.run(
        NoticeSourceName.APPLYHOME,
        (deps, serviceKey, fetchFn) =>
          new ApplyhomeSyncRunner({ ...deps, applyhome: new ApplyhomeApiClient(serviceKey, fetchFn) }),
      );
    });
  }

  private async run(source: NoticeSourceName, createRunner: RunnerFactory): Promise<CronSyncReport> {
    const serviceKey = this.config.get('DATA_GO_KR_SERVICE_KEY', { infer: true });
    if (!serviceKey) throw new Error(SERVICE_KEY_MISSING);
    const kakaoKey = this.config.get('KAKAO_REST_API_KEY', { infer: true });
    if (!kakaoKey) this.logger.warn(KAKAO_KEY_MISSING);
    const deadline = new AbortController();
    const timer = setTimeout(() => deadline.abort(new CronDeadlineError()), CRON_SYNC_DEADLINE_MS);
    try {
      const fetchFn = fetchUntil(deadline.signal);
      const deps = createSyncDependencies(this.prisma, kakaoKey, (message) => this.logger.log(message), fetchFn);
      const summary = await createRunner(deps, serviceKey, fetchFn).run(cronSyncOptionsOf(new Date()));
      const lines = summaryLinesOf(summary);
      for (const line of lines) this.logger.log(line);
      return { source, status: summary.status, runId: summary.runId, lines };
    } finally {
      clearTimeout(timer);
    }
  }

  /** 건너뛴 날도 실행 이력에 실패로 남겨, 점검(`pnpm sync:check`)이 알리고 관리자가 까닭을 볼 수 있게 한다 */
  private async skipApplyhome(): Promise<CronSyncReport> {
    const recorder = new SyncRunRecorder(this.prisma);
    const runId = await recorder.start(NoticeSourceName.APPLYHOME, SyncTrigger.SCHEDULE);
    await recorder.finish(
      runId,
      SyncStatus.FAILED,
      { fetched: 0, created: 0, updated: 0, failed: 0 },
      APPLYHOME_WAITS_FOR_LH,
    );
    this.logger.warn(APPLYHOME_WAITS_FOR_LH);
    return { source: NoticeSourceName.APPLYHOME, status: SyncStatus.FAILED, runId, lines: [APPLYHOME_WAITS_FOR_LH] };
  }

  private async whileNotRunning(work: () => Promise<CronSyncReport>): Promise<CronSyncReport> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof SyncAlreadyRunningError) throw new AppException('CONFLICT');
      throw error;
    }
  }
}
