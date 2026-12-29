/**
 * 오늘(한국 날짜) LH·청약홈 수집이 끝났는지 본다(`pnpm sync:check`). 없거나 실패면 종료 코드 1 — 점검 워크플로(sync-check.yml)가
 * 실패해 GitHub 실패 메일이 온다. 실행 이력만 읽는다
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/database/generated/client.js';
import { CHECKED_SOURCES, type CheckedRun, syncCheckOf } from './sync-check.js';
import type { NoticeSourceName } from '../constants.js';

const EXIT_PROBLEM = 1;
const EXIT_USAGE = 2;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL이 있어야 합니다');
  process.exitCode = EXIT_USAGE;
} else {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    const latest = new Map<NoticeSourceName, CheckedRun | null>();
    for (const source of CHECKED_SOURCES) {
      latest.set(
        source,
        await prisma.syncRun.findFirst({
          where: { source },
          orderBy: { startedAt: 'desc' },
          select: { status: true, startedAt: true, errorMessage: true },
        }),
      );
    }
    const check = syncCheckOf(latest, new Date());
    console.log(check.lines.join('\n'));
    process.exitCode = check.ok ? 0 : EXIT_PROBLEM;
  } finally {
    await prisma.$disconnect();
  }
}
