/** 원인 코드는 Node·undici가 붙이는 대문자 상수(ECONNRESET, UND_ERR_CONNECT_TIMEOUT 등)만 받는다 */
const CAUSE_CODE = /^[A-Z][A-Z0-9_]{1,40}$/;
/** 오류 이름은 클래스 이름(TypeError, TimeoutError 등) 모양만 받는다 */
const ERROR_NAME = /^[A-Za-z][A-Za-z0-9]{0,40}$/;

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

// 시간 초과(DOMException)는 실행 환경에 따라 Error의 인스턴스로 잡히지 않아 속성으로 본다
const nameOf = (value: unknown): string | null =>
  isObject(value) && 'name' in value && typeof value.name === 'string' && ERROR_NAME.test(value.name)
    ? value.name
    : null;

const codeOf = (value: unknown): string | null =>
  isObject(value) && 'code' in value && typeof value.code === 'string' && CAUSE_CODE.test(value.code)
    ? value.code
    : null;

/** 주소가 여러 개면(IPv4·IPv6) 연결 시도마다의 오류가 AggregateError로 묶여 와 첫 번째를 쓴다 */
const firstCauseOf = (error: object): unknown => {
  const cause: unknown = 'cause' in error ? error.cause : undefined;
  if (isObject(cause) && 'errors' in cause && Array.isArray(cause.errors)) {
    const errors: readonly unknown[] = cause.errors;
    return errors[0];
  }
  return cause;
};

/**
 * fetch가 던진 오류를 기록용 이름으로 줄인다('TypeError ECONNRESET'). fetch는 실제 원인을 cause에 담아 'TypeError'만으로는
 * 연결이 끊겼는지 시간이 넘었는지 알 수 없다. 메시지에는 요청 주소(인증키)가 실릴 수 있어 형식을 확인한 이름과 코드만 쓴다
 */
export const networkCauseOf = (error: unknown): string => {
  const name = nameOf(error);
  if (name === null || !isObject(error)) return 'unknown';
  const cause = firstCauseOf(error);
  const detail = codeOf(cause) ?? nameOf(cause);
  return detail === null || detail === name ? name : `${name} ${detail}`;
};
