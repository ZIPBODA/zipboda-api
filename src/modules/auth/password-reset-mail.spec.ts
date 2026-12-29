import { passwordResetMailOf, passwordResetUrlOf } from './password-reset-mail.js';

describe('비밀번호 재설정 메일', () => {
  it('링크는 web 재설정 화면(/password/reset)에 토큰을 붙인다', () => {
    const url = new URL(passwordResetUrlOf('https://zipboda.test', 'abc_DEF-123'));
    expect(url.origin).toBe('https://zipboda.test');
    expect(url.pathname).toBe('/password/reset');
    expect(url.searchParams.get('token')).toBe('abc_DEF-123');
  });

  it('web 주소에 하위 경로가 있으면 그 아래로 잇고, 토큰의 특수문자는 주소에 맞게 바꾼다', () => {
    const url = new URL(passwordResetUrlOf('https://zipboda.test/app', 'a+b/c='));
    expect(url.pathname).toBe('/app/password/reset');
    expect(url.searchParams.get('token')).toBe('a+b/c=');
  });

  it('메일은 받는 사람·제목과 링크·유효 시간(30분)을 담는다', () => {
    const mail = passwordResetMailOf('hong@example.com', 'https://zipboda.test/password/reset?token=x');
    expect(mail).toMatchObject({ to: 'hong@example.com', subject: '[집보다] 비밀번호 재설정 안내' });
    expect(mail.text).toContain('https://zipboda.test/password/reset?token=x');
    expect(mail.text).toContain('30분');
  });
});
