import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { MailSender, type OutgoingMail } from '../src/common/mail/mail-sender.js';
import { Clock } from '../src/common/time/clock.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { AuthRepository } from '../src/modules/auth/auth.repository.js';
import { PasswordResetService } from '../src/modules/auth/password-reset.service.js';

const NOW = new Date('2026-12-04T03:00:00Z');
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const PASSWORD = 'Zipboda!2026';
const NEW_PASSWORD = 'Renewed#2027';

class MovableClock extends Clock {
  current = NOW;

  now(): Date {
    return this.current;
  }

  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

class CapturingMailSender extends MailSender {
  sent: OutgoingMail[] = [];
  failing = false;

  send(mail: OutgoingMail): Promise<void> {
    if (this.failing) return Promise.reject(new Error('업체 오류'));
    this.sent.push(mail);
    return Promise.resolve();
  }
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** 동시 요청 시험 — 잠금 없이 겹치면 링크가 늘어나는지 보려고 조회 뒤 쉬는 시간 */
const RACE_WINDOW_MS = 100;
const CONCURRENT_REQUESTS = 4;

const errorOf = (code: string, message: string) => ({ success: false, data: null, error: { code, message } });
const dataOf = <T>(response: { body: unknown }): T => (response.body as { data: T }).data;

const linkIn = (mail: OutgoingMail): URL => {
  const found = /https?:\/\/\S+/.exec(mail.text);
  if (!found) throw new Error('메일에 링크가 없습니다');
  return new URL(found[0]);
};

const tokenIn = (mail: OutgoingMail): string => {
  const token = linkIn(mail).searchParams.get('token');
  if (!token) throw new Error('링크에 토큰이 없습니다');
  return token;
};

describe('비밀번호 재설정·프로필 API (e2e)', () => {
  const clock = new MovableClock();
  const mailer = new CapturingMailSender();
  let app: NestExpressApplication;
  let prisma: PrismaService;

  // 동의 이력·감사 로그는 트리거가 DELETE를 막아 TRUNCATE로 비운다
  const clean = () => prisma.$executeRaw`TRUNCATE "users", "audit_logs" CASCADE`;
  const server = () => app.getHttpServer();

  const signup = (email = 'hong@example.com') =>
    request(server())
      .post('/api/auth/signup')
      .send({
        name: '홍길동',
        email,
        password: PASSWORD,
        phone: '010-1234-5678',
        agreements: { age14: true, terms: true, privacy: true, marketing: false },
      })
      .expect(201);
  const login = (password: string, email = 'hong@example.com') =>
    request(server()).post('/api/auth/login').send({ email, password });
  const requestLink = (email: string) => request(server()).post('/api/auth/password/reset-request').send({ email });
  const reset = (token: string, newPassword = NEW_PASSWORD) =>
    request(server()).post('/api/auth/password/reset').send({ token, newPassword });
  const refresh = (refreshToken: string) => request(server()).post('/api/auth/token/refresh').send({ refreshToken });
  const getProfile = (accessToken: string) =>
    request(server()).get('/api/me/profile').set('Authorization', `Bearer ${accessToken}`);
  const putProfile = (accessToken: string, body: Record<string, unknown>) =>
    request(server()).put('/api/me/profile').set('Authorization', `Bearer ${accessToken}`).send(body);

  const loggedIn = async () => {
    await signup();
    return dataOf<TokenPair>(await login(PASSWORD).expect(200));
  };
  const auditActions = async () =>
    (await prisma.auditLog.findMany({ orderBy: { id: 'asc' } })).map((log) => log.action);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(MailSender)
      .useValue(mailer)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    clock.current = NOW;
    mailer.sent = [];
    mailer.failing = false;
    await clean();
  });

  afterAll(async () => {
    await clean();
    await app.close();
  });

  describe('비밀번호 재설정 링크 요청', () => {
    it('회원에게 web 재설정 화면 링크를 메일로 보낸다', async () => {
      await signup();
      const response = await requestLink('HONG@example.com').expect(200);
      expect(response.body).toEqual({ success: true, data: null, error: null });

      expect(mailer.sent).toHaveLength(1);
      const [mail] = mailer.sent;
      expect(mail?.to).toBe('hong@example.com');
      const link = linkIn(mail ?? { to: '', subject: '', text: '' });
      expect(link.origin).toBe(new URL(process.env.WEB_BASE_URL ?? '').origin);
      expect(link.pathname).toBe('/password/reset');
      expect(await prisma.passwordResetToken.count()).toBe(1);
      expect(await auditActions()).toEqual(['SIGNUP', 'PASSWORD_RESET_REQUESTED']);
    });

    it('없는 이메일과 카카오 전용 회원에도 같은 응답을 주고 메일은 보내지 않는다', async () => {
      await prisma.user.create({ data: { email: 'kakao@example.com' } });
      const unknown = await requestLink('nobody@example.com').expect(200);
      const kakaoOnly = await requestLink('kakao@example.com').expect(200);
      expect(kakaoOnly.body).toEqual(unknown.body);
      expect(mailer.sent).toHaveLength(0);
      expect(await prisma.passwordResetToken.count()).toBe(0);
    });

    it('1분 안에는 다시 보내지 않고, 1시간에 다섯 번을 보냈으면 같은 응답만 주고 보내지 않으며, 1시간이 지나면 다시 보낸다', async () => {
      await signup();
      await requestLink('hong@example.com').expect(200);
      clock.advance(30 * SECOND_MS);
      await requestLink('hong@example.com').expect(200);
      expect(mailer.sent).toHaveLength(1);

      for (let sent = 1; sent < 5; sent += 1) {
        clock.advance(MINUTE_MS);
        await requestLink('hong@example.com').expect(200);
      }
      expect(mailer.sent).toHaveLength(5);

      // 횟수 초과만 ERR-012를 주면 비밀번호가 있는 회원인지가 드러난다
      clock.advance(MINUTE_MS);
      const limited = await requestLink('hong@example.com').expect(200);
      const unknown = await requestLink('nobody@example.com').expect(200);
      expect(limited.body).toEqual(unknown.body);
      expect(mailer.sent).toHaveLength(5);

      clock.advance(60 * MINUTE_MS);
      await requestLink('hong@example.com').expect(200);
      expect(mailer.sent).toHaveLength(6);
    });
  });

  it('같은 회원에게 동시에 여러 번 와도 링크는 하나만 만들고 메일도 한 번만 보낸다', async () => {
    await signup();
    // 보낸 링크를 센 직후 잠깐 쉬게 해, 잠금이 없으면 다른 요청이 그 사이에 같은 수를 읽고 링크를 더 만들게 한다
    const repository = app.get(AuthRepository);
    const countLinks = repository.findResetLinksSince.bind(repository);
    const spy = jest.spyOn(repository, 'findResetLinksSince').mockImplementation(async (...args) => {
      const links = await countLinks(...args);
      await new Promise((resolve) => setTimeout(resolve, RACE_WINDOW_MS));
      return links;
    });
    const service = app.get(PasswordResetService);
    const client = { ip: null, userAgent: null };
    try {
      await Promise.all(
        Array.from({ length: CONCURRENT_REQUESTS }, () => service.requestLink({ email: 'hong@example.com' }, client)),
      );
    } finally {
      spy.mockRestore();
    }
    expect(await prisma.passwordResetToken.count()).toBe(1);
    expect(mailer.sent).toHaveLength(1);
  });

  it('메일 발송이 실패해도 같은 성공 응답을 준다(회원만 오류를 받으면 가입 여부가 드러난다)', async () => {
    await signup();
    mailer.failing = true;
    const failed = await requestLink('hong@example.com').expect(200);
    const unknown = await requestLink('nobody@example.com').expect(200);
    expect(failed.body).toEqual(unknown.body);
    expect(await prisma.passwordResetToken.count()).toBe(1);
  });

  describe('API-006 비밀번호 재설정', () => {
    it('새 비밀번호로 바꾸고, 모든 기기의 로그인을 끊고, 남은 링크도 못 쓰게 한다', async () => {
      const { refreshToken } = await loggedIn();
      await requestLink('hong@example.com').expect(200);
      clock.advance(MINUTE_MS);
      await requestLink('hong@example.com').expect(200);
      const [older, newer] = mailer.sent.map(tokenIn);

      const response = await reset(newer ?? '').expect(200);
      expect(response.body).toEqual({ success: true, data: null, error: null });

      await login(PASSWORD).expect(401);
      await login(NEW_PASSWORD).expect(200);
      await refresh(refreshToken).expect(401);
      const reused = await reset(newer ?? '').expect(422);
      expect(reused.body).toEqual(errorOf('E006', 'VALIDATION_ERROR'));
      await reset(older ?? '').expect(422);
      expect(await auditActions()).toContain('PASSWORD_RESET');
    });

    it('잠긴 계정도 재설정하면 잠금이 풀린다', async () => {
      await signup();
      for (let attempt = 0; attempt < 5; attempt += 1) await login('Wrong!2026').expect(401);
      await login(PASSWORD).expect(429);

      await requestLink('hong@example.com').expect(200);
      await reset(tokenIn(mailer.sent[0] ?? { to: '', subject: '', text: '' })).expect(200);
      await login(NEW_PASSWORD).expect(200);
    });

    it('30분이 지난 링크·모르는 토큰은 ERR-005, 규칙에 맞지 않는 새 비밀번호는 링크를 쓰지 않고 ERR-005', async () => {
      await signup();
      await requestLink('hong@example.com').expect(200);
      const token = tokenIn(mailer.sent[0] ?? { to: '', subject: '', text: '' });

      await reset('unknown-token').expect(422);
      await reset(token, 'short1!').expect(422);
      await reset(token, 'NoSymbol2026').expect(422);

      clock.advance(30 * MINUTE_MS + SECOND_MS);
      await reset(token).expect(422);
      await login(PASSWORD).expect(200);
    });
  });

  describe('API-090·091 내 프로필', () => {
    it('본인의 이름·이메일·휴대폰과 프로필 항목을 준다(인증 전이라 verified는 false)', async () => {
      const { accessToken } = await loggedIn();
      const response = await getProfile(accessToken).expect(200);
      expect(dataOf(response)).toEqual({
        name: '홍길동',
        email: 'hong@example.com',
        phone: '01012345678',
        verified: false,
        nickname: null,
        bio: null,
        interests: [],
        avatarUrl: null,
      });
    });

    it('로그인하지 않으면 ERR-003', async () => {
      const response = await request(server()).get('/api/me/profile').expect(401);
      expect(response.body).toEqual(errorOf('E004', 'UNAUTHORIZED'));
      await request(server()).put('/api/me/profile').send({}).expect(401);
    });

    it('닉네임·휴대폰·자기소개·관심 분야를 바꾸고, 바뀐 항목 이름만 감사 로그에 남긴다', async () => {
      const { accessToken } = await loggedIn();
      const before = await prisma.user.findUniqueOrThrow({ where: { email: 'hong@example.com' } });
      const response = await putProfile(accessToken, {
        nickname: '  길동이  ',
        phone: '010-9876-5432',
        bio: '청약 준비 중',
        interests: ['청약', '인테리어'],
      }).expect(200);
      expect(dataOf(response)).toMatchObject({
        nickname: '길동이',
        phone: '01098765432',
        bio: '청약 준비 중',
        interests: ['청약', '인테리어'],
        verified: false,
      });

      const after = await prisma.user.findUniqueOrThrow({ where: { email: 'hong@example.com' } });
      expect(after.phoneHash).not.toBe(before.phoneHash);
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'PROFILE_UPDATED' } });
      expect(log.changes).toEqual(['nickname', 'bio', 'interests', 'phone']);
      expect(JSON.stringify(log.changes)).not.toContain('01098765432');
      expect(dataOf(await getProfile(accessToken).expect(200))).toMatchObject({ nickname: '길동이' });
    });

    it('바뀐 것이 없으면 저장하지 않고, 빈 휴대폰은 지금 번호를 두고, 빈 자기소개는 지운다', async () => {
      const { accessToken } = await loggedIn();
      const unchanged = { nickname: '길동이', phone: '010-1234-5678', bio: '안녕', interests: ['가구'] };
      await putProfile(accessToken, unchanged).expect(200);
      await putProfile(accessToken, unchanged).expect(200);
      expect((await auditActions()).filter((action) => action === 'PROFILE_UPDATED')).toHaveLength(1);

      const cleared = await putProfile(accessToken, { ...unchanged, phone: '', bio: '' }).expect(200);
      expect(dataOf(cleared)).toMatchObject({ phone: '01012345678', bio: null });
    });

    it('조회가 준 null(번호·자기소개 없음)을 그대로 보내도 번호는 두고 자기소개는 비운 채로 둔다', async () => {
      const { accessToken } = await loggedIn();
      const fromGet = { nickname: '길동이', phone: null, bio: null, interests: [] };
      const saved = await putProfile(accessToken, fromGet).expect(200);
      expect(dataOf(saved)).toMatchObject({ phone: '01012345678', bio: null });
    });

    it.each([
      ['빈 닉네임', { nickname: '   ' }],
      ['21자 닉네임', { nickname: '가'.repeat(21) }],
      ['301자 자기소개', { bio: '가'.repeat(301) }],
      ['선택지 밖 관심 분야', { interests: ['여행'] }],
      ['겹친 관심 분야', { interests: ['청약', '청약'] }],
      ['휴대폰이 아닌 번호', { phone: '02-123-4567' }],
      ['바꿀 수 없는 이메일', { email: 'new@example.com' }],
    ])('%s는 ERR-005', async (_case, overrides) => {
      const { accessToken } = await loggedIn();
      const body = { nickname: '길동이', phone: '010-1234-5678', bio: '', interests: [], ...overrides };
      const response = await putProfile(accessToken, body).expect(422);
      expect(response.body).toEqual(errorOf('E006', 'VALIDATION_ERROR'));
    });
  });
});
