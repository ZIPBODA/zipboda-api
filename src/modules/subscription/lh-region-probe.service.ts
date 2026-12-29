import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service.js';
import { NoticeSourceName, SyncLevel, SyncStage } from './constants.js';
import {
  LH_LIST_FAILURE_KEY_PREFIX,
  PROBE_FAILURE_CODE,
  PROBE_NOTICE_LIMIT,
  probeLhNotices,
  type ProbeReport,
} from './sync/lh/lh-region-probe.js';

export interface LhRegionProbeReport extends ProbeReport {
  region: string | null;
}

/** 임시 진단(배포 계획 미결 12) — 확인이 끝나면 이 서비스와 경로, 환경 변수를 지운다 */
@Injectable()
export class LhRegionProbeService {
  constructor(private readonly prisma: PrismaService) {}

  async run(serviceKey: string): Promise<LhRegionProbeReport> {
    // 실패 행은 다시 실패해도 created_at이 그대로라, 가장 최근 실행에서 실패한 공고부터 고른다(오래 남은 사라진 공고보다).
    // 공고 수집 실패만 ERROR다 — 같은 NETWORK 코드인 단지 사진 페이지 실패(WARNING)가 공고 자리를 차지하지 않게
    const failures = await this.prisma.syncFailure.findMany({
      where: {
        source: NoticeSourceName.LH,
        stage: SyncStage.FETCH,
        level: SyncLevel.ERROR,
        errorCode: PROBE_FAILURE_CODE,
        resolvedAt: null,
        sourceKey: { not: { startsWith: LH_LIST_FAILURE_KEY_PREFIX } },
      },
      select: { sourceKey: true, payload: true },
      orderBy: [{ syncRun: { startedAt: 'desc' } }, { createdAt: 'asc' }],
      take: PROBE_NOTICE_LIMIT,
    });
    const targets = failures.flatMap(({ sourceKey, payload }) => (sourceKey === null ? [] : [{ sourceKey, payload }]));
    return { region: process.env.VERCEL_REGION ?? null, ...(await probeLhNotices(targets, serviceKey)) };
  }
}
