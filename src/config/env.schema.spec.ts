import { randomBytes } from 'node:crypto';
import { validateEnv } from './env.schema.js';

const AUTH_KEYS = {
  JWT_ACCESS_SECRET: 'test-access-token-secret-0123456789abcdef',
  PII_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  PII_HASH_KEY: randomBytes(32).toString('base64'),
};

const REQUIRED = { DATABASE_URL: 'postgresql://local/db', WEB_BASE_URL: 'http://localhost:3001', ...AUTH_KEYS };

describe('환경 변수 검사', () => {
  it('기본값을 채우고 허용 출처를 목록으로 나눈다', () => {
    const env = validateEnv({
      ...REQUIRED,
      WEB_BASE_URL: 'https://zipboda.test/',
      CORS_ORIGINS: 'http://a.test, http://b.test,',
    });
    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: 'postgresql://local/db',
      CORS_ORIGINS: ['http://a.test', 'http://b.test'],
      WEB_BASE_URL: 'https://zipboda.test',
      ...AUTH_KEYS,
    });
  });

  it('DB 주소가 없거나 포트가 숫자가 아니면 기동을 멈춘다', () => {
    expect(() => validateEnv({ ...AUTH_KEYS, WEB_BASE_URL: 'http://localhost:3001' })).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ ...REQUIRED, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('web 주소가 없거나 주소 형식이 아니면 기동을 멈춘다', () => {
    expect(() => validateEnv({ DATABASE_URL: 'postgresql://local/db', ...AUTH_KEYS })).toThrow(/WEB_BASE_URL/);
    expect(() => validateEnv({ ...REQUIRED, WEB_BASE_URL: 'zipboda' })).toThrow(/WEB_BASE_URL/);
  });

  it('인증 키가 없거나 짧거나 base64가 아니면 기동을 멈춘다', () => {
    expect(() => validateEnv({ DATABASE_URL: 'postgresql://local/db', WEB_BASE_URL: 'http://localhost:3001' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
    expect(() => validateEnv({ ...REQUIRED, JWT_ACCESS_SECRET: 'short' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv({ ...REQUIRED, PII_ENCRYPTION_KEY: randomBytes(16).toString('base64') })).toThrow(
      /PII_ENCRYPTION_KEY/,
    );
    expect(() => validateEnv({ ...REQUIRED, PII_ENCRYPTION_KEY: '이건-base64가-아니다' })).toThrow(
      /PII_ENCRYPTION_KEY/,
    );
    expect(() => validateEnv({ ...REQUIRED, PII_HASH_KEY: randomBytes(16).toString('base64') })).toThrow(
      /PII_HASH_KEY/,
    );
    expect(() => validateEnv({ ...REQUIRED, PII_HASH_KEY: REQUIRED.PII_ENCRYPTION_KEY })).toThrow(/PII_HASH_KEY/);
  });

  it('매일 예약 수집용 변수는 비어 있어도(.env.example 그대로) 기동을 막지 않는다', () => {
    expect(() =>
      validateEnv({ ...REQUIRED, CRON_SECRET: '', DATA_GO_KR_SERVICE_KEY: '', KAKAO_REST_API_KEY: '' }),
    ).not.toThrow();
  });

  it('재설정 링크의 web 주소는 http(s)만 받는다 — javascript: 같은 주소가 메일 링크가 되지 않게', () => {
    for (const WEB_BASE_URL of ['javascript:alert(1)', 'ftp://zipboda.test', 'mailto:a@b.test']) {
      expect(() => validateEnv({ ...REQUIRED, WEB_BASE_URL })).toThrow(/WEB_BASE_URL/);
    }
    expect(validateEnv({ ...REQUIRED, WEB_BASE_URL: 'https://zipboda.test/app/' }).WEB_BASE_URL).toBe(
      'https://zipboda.test/app',
    );
  });
});
