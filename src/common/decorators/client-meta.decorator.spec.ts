import { inetAddressOrNull } from './client-meta.decorator.js';

describe('기록할 클라이언트 IP', () => {
  it.each(['203.0.113.7', '2001:db8::1', '::ffff:127.0.0.1'])('주소 형식(%s)이면 그대로 쓴다', (ip) => {
    expect(inetAddressOrNull(ip)).toBe(ip);
  });

  it.each(['unknown', '203.0.113.7, 198.51.100.1', '999.1.1.1', ''])('주소가 아니면(%s) 기록하지 않는다', (ip) => {
    expect(inetAddressOrNull(ip)).toBeNull();
  });

  it('IP를 알 수 없으면 기록하지 않는다', () => {
    expect(inetAddressOrNull(undefined)).toBeNull();
  });
});
