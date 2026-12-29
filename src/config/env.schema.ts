import { z } from 'zod';

const DEFAULT_PORT = 4000;

const commaSeparated = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean),
  );

const MIN_JWT_SECRET_LENGTH = 32;
const AES_256_KEY_BYTES = 32;
const MIN_HMAC_KEY_BYTES = 32;

const base64Bytes = (value: string): Buffer => Buffer.from(value, 'base64');
/** Buffer.from은 base64가 아닌 글자를 조용히 버려, 되돌려 같은지까지 봐야 잘못 붙여 넣은 키를 막는다 */
const isBase64 = (value: string): boolean => base64Bytes(value).toString('base64') === value;

const base64Key = (description: string, isValidLength: (bytes: number) => boolean) =>
  z.string().refine((value) => isBase64(value) && isValidLength(base64Bytes(value).length), { message: description });

/** 앱이 뜰 때 한 번 검사한다 — 빠진 설정은 첫 요청이 아니라 기동 단계에서 드러나야 한다 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    // Vercel이 배포마다 넣고 운영 배포만 production이다(로컬·CI에는 없다)
    VERCEL_ENV: z.enum(['production', 'preview', 'development']).optional(),
    PORT: z.coerce.number().int().positive().default(DEFAULT_PORT),
    DATABASE_URL: z.string().min(1),
    CORS_ORIGINS: commaSeparated,
    JWT_ACCESS_SECRET: z.string().min(MIN_JWT_SECRET_LENGTH),
    PII_ENCRYPTION_KEY: base64Key('base64로 32바이트여야 합니다', (bytes) => bytes === AES_256_KEY_BYTES),
    PII_HASH_KEY: base64Key('base64로 32바이트 이상이어야 합니다', (bytes) => bytes >= MIN_HMAC_KEY_BYTES),
    // 메일 속 비밀번호 재설정 링크가 web 화면을 가리킨다 — http(s)만 받고(javascript: 같은 주소가 링크가 되지 않게), 끝의 '/'는 버려 경로를 이을 때 겹치지 않게 한다
    WEB_BASE_URL: z.url({ protocol: /^https?$/ }).transform((value) => value.replace(/\/+$/, '')),
    // 매일 예약 수집(Vercel Cron) 전용. 비어 있어도 기동은 막지 않는다 — 비밀값이 없으면 수집 경로가 닫히고, 카카오 키가 없으면 좌표만 건너뛴다
    CRON_SECRET: z.string().optional(),
    DATA_GO_KR_SERVICE_KEY: z.string().optional(),
    KAKAO_REST_API_KEY: z.string().optional(),
  })
  // 한 키를 암호화와 HMAC 두 용도에 쓰지 않는다 — 한쪽 키가 새면 다른 쪽까지 함께 깨진다(ERD §5 규칙 21)
  .refine((env) => env.PII_HASH_KEY !== env.PII_ENCRYPTION_KEY, {
    path: ['PII_HASH_KEY'],
    message: '암호화 키와 다른 값이어야 합니다',
  });

export type Env = z.infer<typeof envSchema>;

export const validateEnv = (raw: Record<string, unknown>): Env => {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`환경 변수 설정 오류: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
};
