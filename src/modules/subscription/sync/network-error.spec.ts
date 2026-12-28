import { networkCauseOf } from './network-error.js';

const fetchFailed = (cause: unknown) => new TypeError('fetch failed', { cause });

describe('네트워크 오류 원인', () => {
  it('fetch가 cause에 담은 코드를 이름 뒤에 붙인다', () => {
    expect(networkCauseOf(fetchFailed(Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' })))).toBe(
      'TypeError ECONNRESET',
    );
    expect(networkCauseOf(fetchFailed({ code: 'UND_ERR_CONNECT_TIMEOUT' }))).toBe('TypeError UND_ERR_CONNECT_TIMEOUT');
  });

  it('여러 주소로 연결을 시도해 묶여 온 오류는 첫 번째 원인을 쓴다', () => {
    const aggregate = new AggregateError([Object.assign(new Error('connect'), { code: 'ETIMEDOUT' })], '');
    expect(networkCauseOf(fetchFailed(aggregate))).toBe('TypeError ETIMEDOUT');
  });

  it('코드가 없으면 원인의 이름을, 원인이 없으면 오류 이름만 쓴다', () => {
    expect(networkCauseOf(fetchFailed(new RangeError('x')))).toBe('TypeError RangeError');
    expect(networkCauseOf(new DOMException('signal timed out', 'TimeoutError'))).toBe('TimeoutError');
  });

  it('주소가 실릴 수 있는 메시지와 형식이 다른 코드·이름은 쓰지 않는다', () => {
    const secretUrl = 'https://apis.data.go.kr/x?serviceKey=secret';
    expect(networkCauseOf(new TypeError(`fetch failed ${secretUrl}`, { cause: { code: secretUrl } }))).toBe(
      'TypeError',
    );
    expect(networkCauseOf(new TypeError('fetch failed', { cause: { name: secretUrl } }))).toBe('TypeError');
    expect(networkCauseOf(Object.assign(new Error('x'), { name: secretUrl }))).toBe('unknown');
    expect(networkCauseOf('fetch failed')).toBe('unknown');
  });
});
