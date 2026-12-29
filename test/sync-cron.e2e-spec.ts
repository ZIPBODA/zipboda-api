import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { APPLYHOME_WAITS_FOR_LH } from '../src/modules/subscription/sync/sync-cron.js';

const CRON_SECRET = 'e2e-cron-secret-'.padEnd(48, 'x');
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** 예약 실행이 끊긴 것으로 보는 기준(10분)을 넘긴 시각 */
const STALE_SCHEDULED_MINUTES = 15;

const dataOf = <T>(response: { body: unknown }): T => (response.body as { data: T }).data;

describe('매일 예약 수집 경로 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const clean = () => prisma.$executeRaw`TRUNCATE "sync_runs" CASCADE`;
  const call = (path: string, authorization?: string) => {
    const pending = request(app.getHttpServer()).get(`/api/internal/cron/${path}`);
    return authorization === undefined ? pending : pending.set('Authorization', authorization);
  };

  beforeAll(async () => {
    // 설정 모듈은 앱 모듈을 불러올 때 환경 변수를 읽어, 그 전에 넣는다(실제 원천은 부르지 않는 경우만 시험한다)
    process.env.CRON_SECRET = CRON_SECRET;
    process.env.DATA_GO_KR_SERVICE_KEY = 'e2e-service-key';
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await clean();
  });

  afterAll(async () => {
    await clean();
    await app.close();
    delete process.env.CRON_SECRET;
    delete process.env.DATA_GO_KR_SERVICE_KEY;
  });

  it('Vercel Cron 비밀값이 없거나 틀리거나 Bearer 꼴이 아니면 401이고 수집하지 않는다', async () => {
    for (const authorization of [undefined, 'Bearer wrong', CRON_SECRET]) {
      expect((await call('sync-lh', authorization)).status).toBe(401);
      expect((await call('sync-applyhome', authorization)).status).toBe(401);
    }
    expect(await prisma.syncRun.count()).toBe(0);
  });

  it('오늘 LH 수집이 없으면(어제 것뿐) 청약홈을 돌리지 않고 실행 이력에 실패와 까닭을 남긴다', async () => {
    const yesterday = new Date(Date.now() - DAY_MS);
    await prisma.syncRun.create({
      data: { source: 'LH', trigger: 'SCHEDULE', status: 'SUCCEEDED', startedAt: yesterday, finishedAt: yesterday },
    });

    const response = await call('sync-applyhome', `Bearer ${CRON_SECRET}`);

    expect(response.status).toBe(200);
    expect(dataOf<unknown>(response)).toMatchObject({ source: 'APPLYHOME', status: 'FAILED' });
    expect(await prisma.syncRun.findMany({ where: { source: 'APPLYHOME' } })).toMatchObject([
      { trigger: 'SCHEDULE', status: 'FAILED', errorMessage: APPLYHOME_WAITS_FOR_LH },
    ]);
  });

  it('같은 원천이 이미 돌고 있으면(Cron이 두 번 부름) 뒤의 호출은 409로 끝나고 기록을 늘리지 않는다', async () => {
    await prisma.syncRun.create({
      data: { source: 'APPLYHOME', trigger: 'SCHEDULE', status: 'RUNNING', startedAt: new Date() },
    });

    expect((await call('sync-applyhome', `Bearer ${CRON_SECRET}`)).status).toBe(409);
    expect(await prisma.syncRun.count({ where: { source: 'APPLYHOME' } })).toBe(1);
  });

  it('LH가 이미 돌고 있으면 예약 LH 호출도 원천을 부르기 전에 409로 끝난다', async () => {
    await prisma.syncRun.create({ data: { source: 'LH', trigger: 'CLI', status: 'RUNNING', startedAt: new Date() } });

    expect((await call('sync-lh', `Bearer ${CRON_SECRET}`)).status).toBe(409);
    expect(await prisma.syncRun.count({ where: { source: 'LH' } })).toBe(1);
  });

  it('300초에 끊겨 RUNNING으로 남은 예약 실행은 10분이 지나면 다음 실행이 정리한다(명령 실행은 3시간)', async () => {
    const startedAt = new Date(Date.now() - STALE_SCHEDULED_MINUTES * MINUTE_MS);
    const killed = await prisma.syncRun.create({
      data: { source: 'APPLYHOME', trigger: 'SCHEDULE', status: 'RUNNING', startedAt },
    });

    expect((await call('sync-applyhome', `Bearer ${CRON_SECRET}`)).status).toBe(200);
    expect(await prisma.syncRun.findUniqueOrThrow({ where: { id: killed.id } })).toMatchObject({ status: 'FAILED' });
    expect(await prisma.syncRun.count({ where: { source: 'APPLYHOME' } })).toBe(2);
  });
});
