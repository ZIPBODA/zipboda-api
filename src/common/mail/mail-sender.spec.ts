import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import { LogMailSender, mailSenderFor, UnconfiguredMailSender } from './mail-sender.js';

const mail = {
  to: 'hong@example.com',
  subject: '[집보다] 비밀번호 재설정 안내',
  text: 'https://web/reset?token=secret',
};

describe('메일 발송', () => {
  afterEach(() => jest.restoreAllMocks());

  it('개발용은 받는 사람과 본문(링크)을 로그에 남긴다', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    await new LogMailSender().send(mail);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('token=secret'));
  });

  it('운영(업체 없음)은 보내지 않고, 받는 사람·링크는 로그에 남기지 않는다', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    await new UnconfiguredMailSender().send(mail);
    const written = [...warn.mock.calls, ...log.mock.calls].flat().join(' ');
    expect(written).toContain('비밀번호 재설정 안내');
    expect(written).not.toContain('token=secret');
    expect(written).not.toContain('hong@example.com');
  });
});

describe('발송기 고르기', () => {
  it('받는 사람·링크를 로그에 남기는 개발용은 Vercel 밖의 로컬·CI에서만 쓴다', () => {
    expect(mailSenderFor({ NODE_ENV: 'development' })).toBeInstanceOf(LogMailSender);
    expect(mailSenderFor({ NODE_ENV: 'test' })).toBeInstanceOf(LogMailSender);
  });

  it('Vercel 배포는 운영·미리보기 모두, NODE_ENV가 development여도 보내지 않는다(판별이 어긋나면 닫힌다)', () => {
    for (const VERCEL_ENV of ['production', 'preview', 'development'] as const) {
      expect(mailSenderFor({ NODE_ENV: 'development', VERCEL_ENV })).toBeInstanceOf(UnconfiguredMailSender);
    }
  });

  it('Vercel 밖에서 NODE_ENV=production으로 띄운 서버도 보내지 않는다', () => {
    expect(mailSenderFor({ NODE_ENV: 'production' })).toBeInstanceOf(UnconfiguredMailSender);
  });
});
