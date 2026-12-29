import { jest } from '@jest/globals';
import type { PrismaService } from '@/database/prisma.service.js';
import { LhRegionProbeService } from './lh-region-probe.service.js';

describe('LH 지역 진단 대상 고르기', () => {
  it('최근 실행에서 네트워크로 실패한 공고 수집만 고른다 — 목록 단계·단지 사진 실패는 뺀다', async () => {
    const findMany = jest.fn(() => Promise.resolve([]));
    const service = new LhRegionProbeService({ syncFailure: { findMany } } as unknown as PrismaService);

    const report = await service.run('service-key');

    expect(report).toMatchObject({ results: [], skipped: [] });
    expect(findMany).toHaveBeenCalledWith({
      where: {
        source: 'LH',
        stage: 'FETCH',
        level: 'ERROR',
        errorCode: 'NETWORK',
        resolvedAt: null,
        sourceKey: { not: { startsWith: 'list:' } },
      },
      select: { sourceKey: true, payload: true },
      orderBy: [{ syncRun: { startedAt: 'desc' } }, { createdAt: 'asc' }],
      take: 5,
    });
  });
});
