import type { OutgoingMail } from '@/common/mail/mail-sender.js';
import {
  PASSWORD_RESET_MAIL_SUBJECT,
  PASSWORD_RESET_PAGE_PATH,
  PASSWORD_RESET_TOKEN_TTL_MINUTES,
} from './constants.js';

/**
 * web 재설정 화면(AUTH-04)이 주소의 token으로 API-006을 부른다. web이 하위 경로(예: /app)에 있어도 그 아래로 잇는다 — WEB_BASE_URL
 * 끝의 '/'는 설정 검사에서 버린다
 */
export const passwordResetUrlOf = (webBaseUrl: string, token: string): string =>
  `${webBaseUrl}${PASSWORD_RESET_PAGE_PATH}?${new URLSearchParams({ token })}`;

export const passwordResetMailOf = (to: string, resetUrl: string): OutgoingMail => ({
  to,
  subject: PASSWORD_RESET_MAIL_SUBJECT,
  text: [
    '안녕하세요, 집보다입니다.',
    '',
    `아래 링크에서 새 비밀번호를 정해 주세요. 링크는 ${PASSWORD_RESET_TOKEN_TTL_MINUTES}분 동안 한 번만 쓸 수 있습니다.`,
    resetUrl,
    '',
    '비밀번호 재설정을 요청하지 않으셨다면 이 메일을 무시하셔도 됩니다.',
  ].join('\n'),
});
