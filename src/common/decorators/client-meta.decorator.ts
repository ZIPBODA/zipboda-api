import { isIP } from 'node:net';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface ClientMeta {
  ip: string | null;
  userAgent: string | null;
}

// audit_logs.ip·refresh_tokens.created_ip는 inet이라 주소가 아닌 값이면 INSERT가 실패한다. Vercel 배포는 trust proxy를 켜
// req.ip가 X-Forwarded-For 값 그대로이므로, 앞단이 그 헤더를 덮어쓰지 않는 경로에서 온 엉뚱한 값은 기록하지 않는다
export const inetAddressOrNull = (ip: string | undefined): string | null => (ip && isIP(ip) !== 0 ? ip : null);

export const ClientMetaOf = createParamDecorator((_data: unknown, context: ExecutionContext): ClientMeta => {
  const request = context.switchToHttp().getRequest<Request>();
  return { ip: inetAddressOrNull(request.ip), userAgent: request.get('user-agent') ?? null };
});
