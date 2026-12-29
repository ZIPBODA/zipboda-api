import { Controller, Get, Headers } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppException } from '@/common/errors/app.exception.js';
import type { Env } from '@/config/env.schema.js';
import { type LhRegionProbeReport, LhRegionProbeService } from './lh-region-probe.service.js';
import { probeAuthorized } from './sync/lh/lh-region-probe.js';

/** 임시 진단(배포 계획 미결 12) — 확인이 끝나면 이 경로와 환경 변수를 지운다 */
@Controller('internal/lh-region-probe')
export class LhRegionProbeController {
  constructor(
    private readonly probe: LhRegionProbeService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  async run(@Headers('x-probe-secret') secret: string | undefined): Promise<LhRegionProbeReport> {
    const serviceKey = this.config.get('PUBLIC_DATA_SERVICE_KEY', { infer: true });
    // .env.example을 그대로 복사한 로컬처럼 빈 값이면 키가 없는 것과 같다
    const hasServiceKey = serviceKey !== undefined && serviceKey !== '';
    if (!probeAuthorized(this.config.get('LH_PROBE_SECRET', { infer: true }), secret) || !hasServiceKey) {
      throw new AppException('NOT_FOUND');
    }
    return this.probe.run(serviceKey);
  }
}
