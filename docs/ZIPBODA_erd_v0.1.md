# 집보다(Zipboda) ERD 및 스키마 정의서

## 1. 문서 정보

| 항목 | 내용 |
|------|------|
| 문서명 | 집보다(Zipboda) ERD 및 스키마 정의서 |
| 버전 | v0.4.7 |
| 작성일 | 2026-10-22 |
| 기반 문서 | /docs/ZIPBODA_development-plan_v0.1.md, /src/database/schema.prisma, /docs/ZIPBODA_api-contract-delta.md, /docs/ZIPBODA_public-data-sources_v0.1.md, /docs/ZIPBODA_erd-draft_v0.1.md, ../zipboda-web/docs/ZIPBODA_API 및 인터페이스 정의서_v0.1.xlsx, ../zipboda-web/docs/ZIPBODA_요구사항정의서_v0.1.xlsx, ../zipboda-web/src/entities/subscription/model/types.ts, ../zipboda-web/src/features/auth/ui/SignupForm.tsx, ../zipboda-web/src/features/auth/config/constants.ts, ../zipboda-web/src/widgets/my-page/model/types.ts |

### 변경 이력

| 버전 | 날짜 | 작성자 | 변경 내용 |
|------|------|--------|-----------|
| v0.1.0 | 2026-10-22 | Claude | 신규 작성 — S0~S2 범위 테이블(subscriptions·subscription_units·floorplans) 정의, 코드값 저장 규칙(ITF 정수 + CHECK), 공고 상태 계산 규칙, 개발용 시드 출처·제거 시점, 다음 스테이지 테이블 목록 |
| v0.2.0 | 2026-10-22 | Claude | v0.1 사용자 승인(S0 수용 기준 'ERD 승인' 충족) 반영. floorplans.exclusive_area를 decimal(7,2)→decimal(9,4)로 넓힘 — 매입임대 전용면적(14.6475㎡ 등)이 소수 넷째 자리까지 있어 반올림되던 문제(마이그레이션 widen_exclusive_area). §7 미결 4번(정의서에 없는 필드)을 계약 차이 문서로 옮기고, 미결 5번(목록 쿼리 SQL 이전 — 상태 거르기·필터 선택지는 이번에 옮기고 정렬만 남김) 추가 |
| v0.2.1 | 2026-10-22 | Claude | §2 다음 스테이지 테이블 목록을 전체 ERD 초안(/docs/ZIPBODA_erd-draft_v0.1.md v0.2.0) §7 도입 순서와 맞춤 — 상태 '예정'→'초안', S1에 권한·OTP·휴대폰 인증·약관·미디어·감사 로그, S2에 알림함·푸시 기기, S3 테이블 이름(subscription_marks·subscription_follows·alert_filters), S4 원본 PDF·평면도 모델, S5에서 알림함·감사 로그를 빼고 알림 발송·통계를 넣음. §7 미결 1·3번에 초안 권장안(source_key, D9) 연결, 미결 5번의 필터 선택지 방식을 groupBy와 상태별 존재 확인으로 고침. 기반 문서에 계약 차이 문서 추가 |
| v0.2.2 | 2026-10-22 | Claude | §7 미결 5번에 목록 응답 시간 기준선(합성 공고 1천·3천·1만 건, 동시 1·10, /test/perf) 기록 — 1만 건·동시 10에서 필터 없는 목록 P95 540~578ms로 S2 기준(≤500ms) 초과. SQL 정렬 착수 시점을 '수만 건'에서 'API-114 연계로 실제 건수 확인 시, 늦어도 5천 건 전·S2 완료 전'으로 앞당김. 필터 선택지의 면적 groupBy가 서로 다른 면적 수만큼 읽는 점 추가 |
| v0.2.3 | 2026-10-23 | Claude | §7 미결 5번(목록 정렬 SQL 이전) 해결 — 조건·정렬·페이지·건수를 DB가 하고 id 동순위는 COLLATE "C", 필터 선택지 면적은 구간별 존재 확인. 1만 건·동시 10 목록 P95 540~578ms→39~43ms, 5만 건 177~211ms 기록. 미결 6번(지도 핀 개수 — 5만 건에서 P95 1.8초, 상한·서버 클러스터링 검토, Docker Postgres shm_size 주의) 추가 |
| v0.2.4 | 2026-10-26 | Claude | §7 미결 1번(공고 식별자)·2번(공급 주택형 원천)에 공공데이터 원천 조사(/docs/ZIPBODA_public-data-sources_v0.1.md) 결과 연결 — 원천별 복합 source_key·기관 원천 우선, LH 공급정보·청약홈 주택형 오퍼레이션. 기반 문서에 원천 조사 문서 추가 |
| v0.3.0 | 2026-10-27 | Claude | **공공데이터 연계(API-114)에 맞춘 구조 개편 — 사용자 승인 대기.** LH 실데이터(서울·인천·경기 공고 999건) 조사 결과를 근거로 공고를 notices(공고)·notice_sources(원천 참조)·complexes(단지·건물)로 나누고, subscriptions를 '공고×단지 한 칸'으로 바꿈. 일정은 단지·대상마다 달라 subscriptions와 새 subscription_schedules에 둠. subscription_units를 주택형 원문·전용/공급면적·면적 구간·세대수·금액(원)·가격 안내로 재정의. floorplans를 단지(complex_id)에 붙임(같은 건물이 여러 공고에 반복). sync_runs·sync_failures 정의. 저장 규칙에 정정공고·단지 판별·날짜·금액 정규화, 면적 구간 필터 규칙 추가. 시드를 가짜 공고 없이 단지 9개·평면도 66건으로 축소. 미결 1·2번 해결, 7~11번 추가. 사용자 결정(2026-10-27): 평면도 없는 공고도 노출, 공고×단지 한 칸, 수집 범위는 분양·건설임대·매입임대, 시드는 실제 공고와 연결 후 제거 |
| v0.3.1 | 2026-10-27 | Claude | **독립 검토 반영 — 사용자 승인 대기.** ① 단지 정보가 없는 공고(경기북부 매입임대 — 주택 목록이 첨부 xlsx뿐)도 노출되게 subscriptions.complex_id를 NULL 허용으로 바꾸고 공고 단위 칸을 공고당 하나로 제한. ② 단지 판별을 이름 단독에서 '주소 우선 → 별칭' 순서로 바꾸고 complex_aliases(원천 이름 → 단지, 자동·관리자 확인 구분)를 신설. 일반명('매입다가구(경기부천시)')은 단지로 합치지 않음. 이름으로만 이어진 칸에는 평면도를 보여 주지 않음(subscriptions.complex_match). ③ 정정공고를 새 공고로 두지 않고 같은 공고에 원천 참조를 더하는 방식으로 바꿔 공고·칸 id를 유지(superseded_by_id 삭제, notices.title_key 신설, 접미어 '(정정공고)'·공백 정리 포함). ④ subscription_schedules를 종류(APPLY·DOC_TARGET·DOC_SUBMIT·VIEWING·WINNER·WINNER_DOC·CONTRACT)와 날짜·시각 분리 구조로 일반화하고, 연계시스템별 필드 대응·접수 마감 날짜와 시각이 어긋날 때의 우선순위·일정의 단지 배정 규칙을 정함. ⑤ 원천별로 덮어쓸 열을 나눔(규칙 12·13 충돌 해소). ⑥ subscription_units에 호수·층·안내 열 추가, label NULL 허용, 매핑 안 된 원문은 notice_sources.raw_payload에 보존. ⑦ complexes에 단지 전용면적 범위 추가(주택형 행이 없는 영구임대 등이 면적 필터에서 빠지던 문제). ⑧ 공급 유형 코드 → 수집 분류표(규칙 14), 행 단위 지역(규칙 15), 대표 이미지 확장자 규칙 추가. ⑨ §2.1의 '임대 03·분양 02' 서술을 연계시스템 코드 기준으로 고침(10년 공공임대가 02), '409개 중 324개'를 이름 반복으로 정정. ⑩ API 대응 표(§4.10→§4.11, complex_aliases가 §4.4에 들어가 번호가 밀림)에 빠진 필드(postDate·applyStartDate·contractDate·applyUrl·supplyUnits·recruitCount·units 세부)와 NULL 처리를 채움. ⑪ FK를 공고→칸·단지→칸·단지→평면도 RESTRICT로 바꾸고 §8 이행 순서(평면도 66건 보존)를 신설. ⑫ sync_failures에 level(ERROR·WARNING)·중복 방지 UNIQUE, sync_runs에 원천별 동시 실행 방지 추가. 미결 12~14번 추가 |
| v0.3.2 | 2026-11-02 | Claude | v0.3.1 사용자 승인(2026-11-02) 반영 — §2 '정의' 테이블 10개(notices·notice_sources·complexes·complex_aliases·subscriptions·subscription_schedules·subscription_units·floorplans·sync_runs·sync_failures)를 확정으로 표시하고 §8 이행 순서로 PR 1 마이그레이션 착수 가능. 미결 13(든든전세 포함·051 공가세대 분류)은 승인 범위에서 지금 분류표(든든전세 포함, 051 분양)를 유지하고 PR 2 착수 전 확인으로 남김. 스키마 내용 변경 없음 |
| v0.3.3 | 2026-11-02 | Claude | PR 1(스키마 이전) 구현 반영 — 마이그레이션 `20261102000000_notice_complex_structure`(§8 1~5, 개발 DB 복사본에서 평면도 66건이 단지 9곳에 그대로 붙는 것과 빈 DB에서의 적용을 확인). §4.11 `sizes`를 주택형 size_type이 아니라 전용면적(㎡) 값으로 고침(지금 응답·web이 전용면적을 쓴다), `units[]`를 구현에 맞춤 — `type`은 null 허용, 호수는 API 평면도와 같은 이름 `unitNumber`, `households` = 이번 공급 세대(없으면 총세대), `price` = 원 단위 금액을 읽은 한 줄(없으면 price_note). §7 미결 5에 v0.3 측정(1만·5만 칸) 기록과 필터 선택지 쿼리 개선(5만 칸 P95 506→31ms) 추가, 미결 6에 v0.3 지도 핀 측정 추가. §8에 실행 기록과 '마이그레이션 직후 시드 필수' 추가. 독립 리뷰 반영 — §5 규칙 8 주소 판별 키에 쉼표 뒤 상세주소·'번지'·'산 12' 표기 정리 추가, 면적 범위 하한·상한 짝 CHECK(마이그레이션 `20261102000100_area_range_pairs`), 미결 15(면적 정보 없는 주택형만 있는 칸) 추가 |
| v0.3.4 | 2026-11-06 | Claude | PR 2a(LH 정규화) 반영 — §5 규칙 14 분류표를 실데이터(서울·인천·경기 공고 1,110건)로 바로잡음: 분류 기준은 상위 유형 + 공급 유형 두 자리 코드(AIS_TP_CD)이고 v0.3.1 표의 세 자리 숫자는 공급정보 유형(SPL_INF_TP_CD)이었음. 매입임대 운영기관 모집은 같은 공급정보 유형(135)에 입주자 모집이 섞여 공고명('운영기관')으로 제외. 미결 10 해결(시드 9곳 이름이 '26년 3차 청년 매입임대' 공고 건물 이름과 완전 일치, 그 공고는 시군구를 주지 않아 시드 별칭 시군구를 비움 — §6), 미결 13 ① 051 공가세대는 분양으로 확인. §4.2 source_params에 PAN_ID 추가. 독립 리뷰 반영 — §4.7 recruit_count에 리츠 당첨자수+예비자수, §5 규칙 8에 공고 안 같은 단지 칸 합치기, 규칙 13에 믿을 수 없는 원천 응답(SS_CODE·빈 상세)은 건드리지 않고 FETCH 오류로, 규칙 15에 시도가 아닌 지역 값은 조회 지역+경고·건너뛴 단지의 공급행·일정은 버림 추가 |
| v0.3.5 | 2026-11-09 | Claude | PR 2b(정규화 결과 저장) 반영 — §4 새 행 id는 Prisma `@default(uuid(7))`(DB 기본값 없음). §5 규칙 7에 우선 원천이 아닌 원천은 참조만 더함·게시일 없는 공고는 묶지 않음·CORRECTION_AMBIGUOUS, 규칙 8에 별칭과 주소 판별이 다른 단지를 가리키면 주소를 따르고 경고(ALIAS_ADDRESS_CONFLICT)·판별 키를 못 만든 주소는 별칭으로 찾음, 규칙 13의 '칸은 지우고 다시 만든다'를 '칸 id는 그대로 두고 값만 바꾼다'로 고침(규칙 7과 어긋나던 문구)·이미 있는 단지는 빈 값만 채움 추가. 독립 리뷰 반영 — notice_sources.correction_marks 추가(마이그레이션 `20261109000000_notice_source_correction_marks`)와 규칙 7에 같은 정정 단계가 이미 있으면 다른 공고(SAME_TITLE_NOT_CORRECTION, 같은 날 같은 이름의 두 공고가 한쪽 칸을 지우던 실패)·관리자 공고는 묶음 후보 아님, 규칙 8의 판별 키 없는 주소는 지어낸 이름이면 주소 원문으로 찾고 별칭을 만들지 않음, 규칙 13에 동시 저장 트랜잭션 잠금, 규칙 15에 여러 조회 지역에 나온 공고는 처음 지역으로 고정. 재검토 반영 — 규칙 6에 주소 없는 일반명 단지 행도 공고 단위 칸, 규칙 13에 잠금 대기 30초(lock_timeout)와 경합 재시도, 미결 9에 청약홈 정정 표시 확인 추가 |
| v0.3.6 | 2026-11-10 | Claude | PR 2c(LH 수집 실행) 반영 — §5 규칙 17(수집 실행) 신설: 서울 → 인천 → 경기 × 상위 유형 목록을 돌고, 목록 행만으로 수집 범위 밖·분류표 밖·모르는 연계시스템을 걸러 상세를 부르지 않으며, 바뀌지 않은 공고는 상세·공급정보를 다시 부르지 않음(목록 비교 열, 접수가 끝나지 않은 공고는 20시간 뒤, 미해결 ERROR가 있는 공고는 늘 다시, 남는 칸이 없던 공고는 NO_LISTING_IN_REGION 경고의 목록 행으로 비교), 이미 받은 공고는 처음 받은 조회 지역으로 고정, 공고 4건 동시 처리·저장 1회 재시도·실행 시간 한도 2시간(남은 공고·단지는 다음 실행)·실행 결과(SUCCEEDED·PARTIAL·FAILED) 판정, 단지 좌표(카카오 주소 검색 — 판별 키 → 주소 원문, 지번·도로명 주소 결과만 OK, 못 찾으면 NOT_FOUND, 인증 오류·호출 한도 초과·연속 5회 실패면 멈춤, 실행당 2,000곳). §4.3 geocode_status NULL은 아직 지오코딩 전. §4.9 RUNNING 정리 기준 3시간·정리된 실행은 결과를 덮어쓰지 않음·failed_count에 실패한 목록 조합 포함·CLI 실행(`pnpm sync:lh`). §4.10 원천 키(목록 `list:{조회 지역}:{상위 유형}`, 좌표 `complex:{단지 id}`)·payload 내용·해결 처리. 첫 실제 수집 기록(2026-11-10, 게시일 2025-11-01~2026-11-10 목록 527건)과 미결 8에 카카오 호출 한도 추가. 독립 검토 반영(조회 지역 고정, 남는 칸 없는 공고 재호출, 일꾼 중단 순서, 정리된 실행 덮어쓰기, 지명 수준 좌표, 2쪽 이후 목록 실패의 retry_count, 닫히지 않는 기록, 상태 판정, DB 주소 출력) |
| v0.3.7 | 2026-11-10 | Claude | PR 3a(청약홈 정규화) 반영 — 청약홈 실데이터(모집공고일 2025-11-01 이후, 다섯 갈래 1,227건 중 사업주체가 공공 4기관이고 서울·인천·경기인 66건)로 §5 규칙 18(청약홈 수집 분류·정규화) 신설: 사업주체(쉼표로 나눈 항목이 기관 이름으로 시작)로 공급기관을 정하고 그 밖은 수집하지 않음, 갈래·구분 코드 분류표(분양전환 가능 임대는 공공임대, 민간임대·생활숙박시설·공공지원 민간임대는 표 밖), 공고 하나 = 칸 하나(공급 위치로 판별 키, 공고명 끝의 회차·국민/민영 표시를 뗀 단지 이름), 주택형(앞 0을 뗀 표기, 일반 + 특별공급 세대, 만원 → 원, 분양전환 가능 임대의 금액은 임대보증금), 정정 표시 없음, 주택형이 비거나 다른 공고가 섞이면 저장하지 않음. 독립 검토 반영(분양전환 임대 금액을 보증금으로, 기관·지역을 분류·응답 검사보다 먼저, 이상 응답·쪽 상한을 오류로, 기관 이름 뒤 조직 이름만 허용, 일부 대상만 온 접수에 전체 기간 보완). 실제 API로 받은 1년치(1,227건 중 수집 대상 66건)를 정규화해 테스트 DB에 저장하는 QA에서 경고·제약 위반이 없음을 확인했다. 사용자 결정(2026-11-10): GH·iH 사업의 민영 주택 공고도 수집, LH 공고는 LH API 공고에 잇고 LH API에 없는 것(민간참여형 등)만 청약홈으로 만든다. §4.6 청약홈 일정 열, §4.7 오피스텔 주택형 열 보강. 미결 9에 실데이터 결과(LH 46건 중 35건이 같은 날·같은 지구·블록, 10건은 LH API에 없음, LH·GH 공공분양은 청약홈 경쟁률이 없음) 기록 |
| v0.3.8 | 2026-11-10 | Claude | PR 3b(원천이 다른 같은 공고 잇기·신청 인원) 반영 — §5 규칙 19 신설: 원천 키·정정 묶음으로 찾지 못한 공고는 기관·게시일·분류·신혼희망 여부가 같고 공고명·단지 이름·주소에서 뽑은 '지구\|블록' 열쇠가 겹치는, 그 원천 참조가 아직 없는 다른 원천의 수집 공고가 하나뿐이면 같은 공고로 잇는다(후보가 여럿이면 CROSS_SOURCE_AMBIGUOUS로 새 공고). 실데이터 확인: 청약홈 66건 중 36건이 개발 DB의 LH 공고와 하나씩 이어지고 후보가 여럿인 공고는 없다(미결 9 해결). 규칙 13에 기관·게시일 잠금 키 추가(LH·청약홈 수집이 동시에 같은 공고를 따로 만들지 않게). 규칙 18에 신청 인원 = 일반공급 신청(모든 순위·거주지역) + 특별공급 신청현황(APT, getAPTSpsplyReqstStus — 지역 × 유형 신청 수 + 기관추천 확정·이전기관), 특별공급 세대가 있는데 신청현황이 없으면 비움, 다른 공고의 경쟁률이 섞이면 저장하지 않음(COMPETITIONS_MISMATCH). 규칙 12에 신청 인원은 그 값을 정하는 원천(청약홈)이 준 때만 쓰고 다른 원천이 다시 써도 지우지 않음, 청약홈이 보조 원천인 공고는 신청 인원을 옮기지 않음. §4.5·4.7 application_count 근거 보강. v0.3.7의 'GH 공공분양은 청약홈 경쟁률이 없다'를 바로잡음 — GH 광교 A17은 일반공급 접수 중이라 경쟁률이 아직 없었고 특별공급 신청현황은 있다(LH 공공분양은 마감 공고도 0건) 독립 검토 반영 — 지구 이름에서 일반 낱말(단지·임대·주택·사업으로 끝나는 말, 공동·테크노밸리)을 빼고 어느 한쪽 공고명의 지구·블록이 겹쳐야 잇기, 다른 원천이 붙은 공고만 후보로 보고 이미 같은 원천이 이어진 같은 현장 공고가 있으면 받는 순서로 차지하지 않게 잇지 않음(CROSS_SOURCE_TAKEN), 잠금을 기관·게시일 전체에서 지구·블록 단위로 좁힘, 신청 인원을 정하지 않는 원천이 다른 원천의 공고를 넘겨받으면 신청 인원을 비움, 보조 원천인 청약홈의 신청 인원은 경고(APPLICATION_COUNT_NOT_APPLIED)로 남김, 셀 수 없는 신청 인원은 비우지 않고 정하지 않음(알던 값 유지)·특별공급만 있는 주택형은 일반공급 0명, 칸이 없는 단지는 지오코딩하지 않음 |
| v0.3.9 | 2026-11-11 | Claude | 미결 13 해결 — 사용자 결정(2026-11-11): 든든전세(매입임대 13-26, 공급정보 유형 144)를 수집 범위에 넣는다. 지금 분류표(규칙 14)가 이미 매입임대로 수집하고 있어 코드 변경은 없다(개발 DB에 공고 19건·칸 218개, 2026-11-11). 규칙 14 매입임대 줄에 결정을 적는다 |
| v0.3.10 | 2026-11-11 | Claude | PR 3c(청약홈 수집 실행) 반영 — §5 규칙 17을 LH·청약홈 수집 실행으로 넓힘: 정규화 뒤 저장·실패 기록·결과 판정·시간 한도·좌표 단계는 두 수집기가 함께 쓰고(sync-run-steps.ts), 청약홈은 다섯 갈래 목록을 모집공고일 범위로 받아 기관·지역·분류로 거른 뒤(민간 분양 1,100여 건은 주택형·경쟁률을 부르지 않는다) 상세 행이 바뀌었거나 진행 중(접수·당첨자 발표·계약 중 가장 늦은 날이 오늘 이후)이고 20시간이 지난 공고, 미해결 ERROR 공고만 다시 받는다. 경쟁률 API는 요청이 겹치면 429를 줘 공고 2건씩 처리하고 429는 쉬었다가 3번까지 다시 부른다. 좌표 경고는 원천과 상관없이 좌표를 얻으면 닫는다. 첫 실제 수집 기록(2026-11-11: 목록 1,231건 → 공공 4기관 66건, LH 공고에 이어짐 36·새 공고 30, 신청 인원 27칸). §4.9 CLI 실행에 `pnpm sync:applyhome` 추가 독립 검토 반영 — 끝났지만 끝나기 전에 받은 공고는 한 번 더 받기, 공고마다 요청을 차례로 보내기(겹친 요청의 재시도가 다음 공고와 겹치지 않게), 목록 단계 경고를 실행 요약의 경고 수에 넣기, §4.9·4.10에 청약홈 원천 키·payload |
| v0.3.11 | 2026-11-11 | Claude | web 실제 API 연결 준비 — §7 미결 6에 실데이터 지도 핀(1,324개, 목록 한 칸 모양으로 바꾼 응답 771KB·0.16초)과 web이 지금 전체 핀을 한 번 받는다는 점 기록. §4.8 floorplans 근거에 API-031 `subscriptionId`(도면을 보여 주는 칸 가운데 목록 마감 임박순 첫 칸)·`image2dUrl` 추가, §4.11 응답 대응표에 `units[].exclusiveArea`·`floorplans[].image2dUrl`·API-031·API-012 `totalCount` 추가, 미결 6에 파라미터 상한·응답 압축 메모 |
| v0.3.12 | 2026-11-12 | Claude | LH 단지 사진 바로잡기 — LH 단지 첨부의 AHFL_URL이 사진 파일이 아니라 사진을 감싼 보기 페이지(HTML)라 web이 그리면 깨지는 것을 확인(개발 DB 409곳). §5 규칙 16에 보기 페이지 `<img>`의 src(onerror 안 this.src 아님, `/upload/` 아래 이미지 파일만)로 image_url을 바꾸는 규칙, LH '파일 없음' 페이지(빈 src)만 사진 없음으로 두기, 모르는 페이지·실패는 보기 주소를 남겨 다시 시도·연속 5회 실패 멈춤·실패 단지 뒤로·10분 상한, 응답에서 보기 주소 숨기기 추가, 규칙 17에 '단지 사진' 단계(공고 처리 뒤·좌표 앞, 실행당 500곳) 추가, §4.4 image_url·§4.10 단지 키 설명 갱신. 2026-11-12 개발 DB 실행에서 409곳 모두 바꿈. web 실제 API 연결 준비(v0.3.11) 다음에 머지한다 |
| v0.3.13 | 2026-11-18 | Claude | 정정 묶음 바로잡기(미결 7 ①·② 확인) — LH는 정정을 거듭해도 "[정정공고]"를 한 번만 붙이는 경우가 있어(개발 DB 8묶음, 같은 공고가 목록에 2~4번 나왔다) §5 규칙 7을 '정정본은 정정 단계가 겹쳐도 묶는다(같은 단계가 이미 있으면 공급 분류·유형이 같을 때만), 원 공고는 원 공고가 이미 있는 묶음에 들지 않는다'로 고치고, 수집이 정정 표시를 뗀 공고명이 같은 공고를 원 공고 → 정정 단계 → 공고번호 순으로 차례로 저장하는 처리 순서를 더했다(저장 순서에 따라 공고 수가 410·411로 갈리던 문제). 개발 DB 바로잡기(공고 443 → 427)와 다른 DB 바로잡는 방법 기록 |
| v0.3.14 | 2026-11-19 | Claude | §5 규칙 9에 LH 날짜 자리 표시값 추가 — 계약 시작·끝(CTRT_ST_DT·CTRT_ED_DT) 9999.12.31·99991231, 입주 예정(MVIN_XPC_YM) 0000.01·0001.01·2999.01·"0000. 0"(연도 0000·0001·2999·9999)은 미정이라 확인된 이 칸에서만 경고 없이 비운다. 2026-11-10 첫 실제 수집의 날짜 경고(UNPARSEABLE_DATE 8·UNPARSEABLE_MONTH 8) 16건이 모두 이 값이었고, 저장한 원천 응답을 다시 정규화하면 0건 |
| v0.3.15 | 2026-11-19 | Claude | §7 미결 6 지도 핀 결정 — 실데이터 핀 1,087개 응답 658KB·gzip 103KB·0.14초라 영역별 조회 없이 전체를 한 번 받는 방식을 유지하고, 같은 단지 칸이 좌표가 같아 포개지는 것(121곳·297개, 한 곳 최대 12개)은 단지 단위 핀 대신 web이 가장 가까운 단계에서도 같은 자리 핀을 'N건' 배지로 묶는다. 핀 id 다시 읽기를 배열 파라미터(`= ANY`) 하나로 바꿔 바인드 파라미터 상한(65,535)을 없앴다 |
| v0.3.16 | 2026-11-24 | Claude | §7 미결 15 해결 — §5 규칙 11 ④를 '주택형 행이 하나도 없을 때'에서 '면적을 아는 주택형(전용면적이나 면적 구간이 있는 행)이 없을 때'로 넓혔다. '2형'처럼 면적을 모르는 주택형만 있는 칸이 단지 면적 범위가 있어도 어떤 면적 구간에도 걸리지 않던 문제. 실데이터(2026-11-24): 면적 모르는 주택형만 있는 칸 69개, 그중 단지 범위가 있는 칸 0개라 지금 결과는 그대로다 |
| v0.3.17 | 2026-11-25 | Claude | §7 미결 4 해결 — API 정의서 v0.6(2026-11-25)에 web 기준으로 먼저 넣은 응답 필드(API-010·011·012·031·095)와 필터 선택지(API-017)를 옮겼다(계약 차이 문서 v0.5.0). §4.11 `noticeTitle`의 '(신규)·계약 차이 문서에 등록' 표시를 지우고, 검색어 행의 목록 조건 이름을 `q`에서 실제 이름 `keyword`로 바로잡았다 |
| v0.4.0 | 2026-11-26 | Claude | **S1 회원·인증 테이블 정의 — 사용자 승인 대기.** 초안(/docs/ZIPBODA_erd-draft_v0.1.md §5.1·5.9)의 S1 테이블 가운데 이메일·카카오 가입과 로그인에 필요한 8개(users·user_roles·social_accounts·refresh_tokens·password_reset_tokens·terms_versions·user_agreements·audit_logs)를 §4.12~4.19로 정의하고 §3에 관계도, §4.20에 API 대응을 더함. §2.2 S1 결정 — 사용자 결정(2026-11-26: 발송은 개발용 구현 먼저·실제 업체는 나중에 메일만, 휴대폰은 번호만 저장, 소셜은 카카오까지)과 권장안(계정 구조, 비밀번호 재설정 이메일 링크, 이름·휴대폰 암호화, refresh 토큰 회전, 카카오 첫 로그인 두 단계 가입, 같은 이메일 자동 잇기 안 함, 로그인 잠금, 약관 버전, 공개 프로필 범위). §5 규칙 20~26(비밀번호·암호화·로그인 잠금·토큰·카카오·재설정·약관), §7 미결 16~19(개인정보처리방침 개정·보존 기간·카카오 가입 약관 화면·관리자 인증), §9 S1 PR 순서 추가. phone_verifications·media_files·admin_mfa·role_permissions·user_permissions는 뒤로 미룸(§2). 기반 문서에 요구사항정의서와 web 가입·마이페이지 파일 추가 |
| v0.4.1 | 2026-11-27 | Claude | v0.4.0 사용자 승인 반영(2026-11-27, 권장안 그대로 '다음 작업 진행') — §2·§2.2·§3·§4.12~4.19의 '승인 대기' 표시를 지움. S1-a(스키마) 구현 반영 — 마이그레이션 `20261127000000_s1_auth`(테이블 8개·CHECK 7개·append-only 트리거·첫 약관 버전 4행, floorplans 시각을 UTC로 읽어 timestamptz로), user_agreements·audit_logs id는 Prisma가 identity를 만들지 못해 bigserial, users.interests NOT NULL은 Prisma가 배열 NULL 여부를 비교하지 않아 마이그레이션에 직접 둠, 트리거 오류 코드는 P0001(다른 코드는 Prisma가 FK 위반 등으로 바꿔 메시지가 사라진다)·행 트리거라 TRUNCATE는 막지 않음(§5 규칙 26). 독립 리뷰 반영 — 카카오 이메일 처리 문구 일치(§4.12), access JWT에 로그인 묶음 id를 담아 본문 없는 로그아웃이 그 묶음을 폐기·동시 재발급 30초 유예(S1-7·규칙 23), 첫 약관 버전의 이용약관 시행일을 web /terms의 2026-09-20으로·개인정보 수집·이용 동의는 본문이 없어 경로를 비움(/privacy는 처리방침)·terms_versions UNIQUE(type, effective_at)와 시행 버전 고르는 기준(S1-11·§4.17·규칙 26), append-only 행 삭제 방법과 권한 회수를 미루는 이유(규칙 26·미결 17), 재설정 토큰 폐기 방법(규칙 25), 카카오 가입 완료 동시 요청(규칙 24), 비밀번호 64자 상한이 이 문서의 추가임을 표시(규칙 20), 미결 16에 수집·이용 동의 본문 |
| v0.4.2 | 2026-11-27 | Claude | S1-b(이메일 가입·로그인·토큰 재발급·로그아웃·내 정보) 구현 반영 — 규칙 20에 이름(1~50자)·휴대폰(숫자만, 010·011·016~019 10~11자리)·특수문자(영문 자판 기호) 입력 규칙, 규칙 22에 없는 이메일의 가짜 해시 검사·틀린 횟수 DB 증가·잠글 때 횟수 0. 정의서와 다른 점은 계약 차이 문서 v0.6.0 §3. 독립 리뷰 반영 — 규칙 22를 비밀번호 검사 전에 시도를 한 UPDATE로 잡는 방식으로(동시에 보낸 틀린 요청이 잠금을 우회하던 문제), 규칙 23에 30초 유예는 몇 번이든·폐기된 토큰이 있는 family는 전부 못 씀(폐기와 재발급이 엇갈린 경우), 규칙 21의 원문 응답에 API-002, §9 S1-e에 프록시 신뢰 설정, 미결 20(IP별 호출 제한) |
| v0.4.3 | 2026-12-28 | Claude | 매일 예약 수집(GitHub Actions) 반영 — §4.9 sync_runs: 예약 실행(SCHEDULE)은 daily-sync.yml(매일 06:17 KST, main만)이 같은 CLI를 `--scheduled`로 부르고 수동 실행은 CLI로 남음, LH가 실패하면 그날 청약홈은 돌지 않음, 취소된 실행은 3시간 동안 다음 실행을 막음. §5 규칙 17: 공고 저장 트랜잭션 한도 60초 → 20분(실행기 미국 ↔ Neon 싱가포르 왕복 때문에 큰 매입임대 공고가 매번 끊김 — 독립 리뷰가 지연 200ms로 재현), 진행 중 공고를 다시 받는 간격 20시간 → 12시간(수동 실행·예약 지연 뒤에도 다음 날 수집이 건너뛰지 않게), 카카오 REST 키는 로컬 .env·GitHub Secrets에만 |
| v0.4.4 | 2026-12-28 | Claude | §5 규칙 17 처리: LH API 호출이 네트워크 오류·502·503·504면 같은 실행에서 2번까지(2초·4초 뒤) 다시 부르되 10초 넘게 걸린 뒤 실패한 시도(시간 초과·느린 504)는 다시 부르지 않고, 상세·공급정보 중 하나가 실패하면 남은 쪽을 취소. 실패 메시지에 시도 횟수, 네트워크 오류면 원인 코드(ECONNRESET 등)·끊긴 단계(응답 전·본문 중) — 청약홈과 LH 단지 사진 보기 페이지의 네트워크 오류 메시지에도 원인 코드. 첫 예약 수집(GitHub 실행기, 미국)에서 LH 상세·공급정보 27건이 원인 모를 TypeError로 실패했다 |
| v0.4.5 | 2026-12-29 | Claude | §5 규칙 17 처리: 실패 메시지에 시도마다 걸린 시간(초, 내림 — 예: 0·15초), 다시 부르지 않는 느린 실패를 "10초 넘게"에서 "10초 이상"으로(코드와 같게) 고치고 예시에 오래 기다리다 닫힌 연결을 더함. 원인 기록 뒤 첫 수집(2026-12-29)에서 남은 LH 네트워크 실패 9건은 모두 `TypeError UND_ERR_SOCKET, 응답 전, 1번 시도`였고 그중 8건은 전날에도 실패한 같은 공고(retry_count 1)였다 — 공고별로 계속 실패하는 것이라 느린 실패를 다시 부르지 않고, 원천이 몇 초 만에 끊는지를 잰다 |
| v0.4.6 | 2026-12-29 | Claude | 매일 예약 수집을 GitHub Actions에서 Vercel Cron(함수 지역 싱가포르)으로 옮김 — 미국 실행기에서 날마다 10초에 끊기던 LH 공고 3건이 싱가포르에서는 0.4~6.7초에 응답했다(2026-12-29 임시 진단 #35, 확인 뒤 제거. 그중 2건은 공급정보가 SS_CODE N인 원천 처리 실패라 계속 실패로 남는다). §4.9 sync_runs: 예약 실행(SCHEDULE)은 `vercel.json`의 Cron이 `GET /api/internal/cron/sync-lh`(06시대 KST)·`/sync-applyhome`(08시대 KST)를 CRON_SECRET으로 부름(명령의 `--scheduled`는 없앰), 청약홈 예약은 오늘 LH 수집이 끝났고 FAILED가 아닐 때만 돌고 아니면 FAILED와 까닭을 남김, 예약 실행의 RUNNING은 10분이 지나면 다음 실행이 정리(함수는 300초를 넘길 수 없다. 명령 실행은 3시간 그대로), Vercel은 실패를 알리지 않아 `sync-check.yml`(09:17·12:17 KST, `pnpm sync:check`)이 오늘 실행이 없거나 RUNNING·FAILED거나 시간 한도로 넘긴 공고가 있으면 실패해 메일로 알림(공개 로그라 오류 원문은 싣지 않음), GitHub Actions 수집은 수동 실행만(`manual-sync.yml`). §5 규칙 17 시간 한도: 예약 실행 3분 + 원천 요청 마감 4분(하던 요청까지 끊어 실패로 남기고 실행을 닫는다), 명령 실행 2시간 그대로. 공공데이터포털 키 환경 변수를 `PUBLIC_DATA_SERVICE_KEY`에서 `DATA_GO_KR_SERVICE_KEY`로(Vercel이 `PUBLIC_` 접두어 변수를 Secret으로 받지 않음) |
| v0.4.7 | 2026-12-29 | Claude | S1-c(비밀번호 재설정·프로필) 구현 반영 — 규칙 25에 요청 경로(`POST /api/auth/password/reset-request`)·링크 주소(`{WEB_BASE_URL}/password/reset?token=…`, http(s)만·하위 경로 유지)·개발용 발송은 Vercel 밖 로컬·CI에서만(Vercel 배포와 NODE_ENV=production은 업체 없이 보내지 않고 링크·받는 사람을 로그에 남기지 않음 — 운영 판별은 사용자 결정 2026-12-29에 따라 VERCEL_ENV)·횟수를 보낸 링크로 셈. 독립 리뷰 반영: 횟수 초과도 ERR-012 대신 같은 성공 응답(가입 여부 노출 방지), 회원별 트랜잭션 잠금으로 동시 요청에도 횟수 유지, 발송 실패도 같은 응답, access 토큰은 만료까지 남음을 명시, 응답 시간 차·쿼리 속 토큰·IP 제한은 S1-e 전 과제로. 규칙 27(프로필 조회·수정: 받는 칸, 닉네임 1~20자·자기소개 300자·관심 분야 web 선택지, 빈 칸·null 휴대폰은 그대로·번호가 바뀌면 인증 비움, 바뀐 항목 이름만 감사 로그) 추가. 정의서와 다른 점은 계약 차이 문서 v0.7.0 §3.6~3.9 |

---

## 2. 범위

개발계획서 §3.1의 ERD 산출물 중 **S0~S2(청약 조회·공공데이터 연계)에 필요한 테이블**을 확정한다. 아래 '정의' 행은 v0.3.1로 사용자 승인을 받았다(2026-11-02). S1 회원·인증 '정의' 행은 v0.4.0에서 정의해 v0.4.1로 사용자 승인을 받았다(2026-11-27, 결정은 §2.2). 나머지 도메인의 초안은 /docs/ZIPBODA_erd-draft_v0.1.md에 있고, 초안의 결정(D1~D14)이 나면 해당 스테이지 착수 시 이 문서로 옮긴다. 아래 '초안' 행은 초안 §7 도입 순서와 같다.

| 상태 | 도메인 | 테이블 | 스테이지 |
|------|--------|--------|----------|
| **정의** | 공고·원천 참조·단지·단지 별칭·목록 한 칸·일정·주택형·평면도 | `notices`, `notice_sources`, `complexes`, `complex_aliases`, `subscriptions`, `subscription_schedules`, `subscription_units`, `floorplans` | S0~S2 |
| **정의** | 공공데이터 동기화 이력·재처리 | `sync_runs`, `sync_failures` | S2(API-114) |
| **정의** | 회원·역할·소셜 계정·로그인 토큰·비밀번호 재설정·약관 동의·감사 로그 | `users`, `user_roles`, `social_accounts`, `refresh_tokens`, `password_reset_tokens`, `terms_versions`, `user_agreements`, `audit_logs` | S1 |
| 초안 | 관리자 2차 인증·세부 권한 | admin_mfa, role_permissions, user_permissions | S1 관리자 인증(API-100·199) 착수 시(미결 19) |
| 초안 | 휴대폰 인증 | phone_verifications | 인증 화면이 생길 때(§2.2 S1-2) |
| 초안 | 미디어(사진 올리기) | media_files | 프로필 사진·커뮤니티 이미지 올리기가 생길 때 |
| 초안 | 알림함·관리자 공고 관리(수정 보호·삭제) | notifications, push_devices, notices.locked_fields·deleted_at | S2(API-093·110~113) |
| 초안 | 관심·신청함·구독·가점 | subscription_marks, subscription_follows, alert_filters, score_profiles | S3 |
| 초안 | 평면도·3D 자산 | source_documents, floorplans 추가 열, floorplan_models, floorplan_assets | S4 |
| 초안 | 집구경·커뮤니티·알림 발송·통계 | inspirations 외 3종, community 7종, notification_templates, notification_campaigns, daily_metrics | S5 |
| 초안 | (2차) 커머스 | brands, products, product_images, product_variants, carts, cart_items, wishlists, orders, order_items, payments, payment_webhook_events, refunds, shipment_events, product_reviews, stock_movements | S6 |

### 2.1 v0.3에서 구조를 바꾼 근거 (LH 실데이터, 2026-10-27)

| 사실 | 구조에 준 영향 |
|------|----------------|
| 공고 하나에 단지가 여러 개다(영구임대 공고 하나에 단지 7곳). 매입임대는 단지 대신 건물 목록(공고당 수십~백여 동)이 온다 | 공고(notices)와 단지(complexes)를 나누고, 목록 한 칸은 공고×단지(subscriptions)로 둔다 |
| 단지·건물 정보가 API에 아예 없는 공고가 있다(경기북부 매입임대 — 공급대상주택목록이 첨부 xlsx뿐) | 단지 없는 '공고 단위 칸'을 공고당 하나 둔다(complex_id NULL) |
| 같은 단지가 여러 공고에 반복된다(같은 단지의 연도별 예비입주자 모집). 매입임대 표본 건물 이름 409개 중 324개가 2개 이상 공고에 나온다 — 단, 이것은 **이름이 같다는 뜻이고 같은 건물인지는 주소로만 확인된다** | 평면도는 공고가 아니라 단지에 붙인다(floorplans.complex_id). 단지 판별은 주소를 먼저 쓰고, 이름으로만 이은 칸에는 평면도를 보여 주지 않는다 |
| 지역만 적은 일반명이 여러 건물에 쓰인다('매입다가구(경기부천시)' 32행이 호별 주소는 모두 다름, '매입다가구(서울노원구)'). 동 이름만 있는 이름('강서화곡동')은 다른 이름의 앞부분과 겹친다 | 일반명은 단지로 합치지 않는다. 이름 판별은 완전 일치·시군구 일치일 때만 한다 |
| 같은 LH 단지가 연계시스템마다 이름이 다르다('서울공릉 신혼희망타운 행복주택' ↔ '서울공릉(복합개발) 1', 둘 다 공릉동 240-1·294세대) | 주소 정규화 키(address_key)로 먼저 판별하고, 원천 이름은 별칭(complex_aliases)으로 여러 개 둔다 |
| 접수 일정이 단지마다(영구임대 단지별 일정 7건), 대상마다(분양 특별공급·무순위·사전청약당첨자) 다르다. 서류 접수·주택 열람·당첨자 서류 제출·계약 일정도 따로 온다 | 일정을 종류·대상별 행(subscription_schedules)으로 두고, 칸에는 요약 날짜만 둔다 |
| 접수 마감 날짜와 접수 시각이 어긋난다(SBSC_ACP_CLSG_DT "2025.09.17" ↔ ACP_DTTM "~ 2025.09.16 16:00"). 시각이 "~"뿐인 일정도 있다 | 날짜와 시각을 나눠 담고, 어느 필드를 날짜 기준으로 삼을지 규칙 9에 고정한다 |
| 정정공고는 공고번호(PAN_ID)가 새로 붙고 원 공고도 그대로 남는다. 원 공고와 정정본의 게시일(PAN_DT)은 같고, 이름이 같아도 게시일이 다르면 다른 차수다. 정정 표시는 접두어 "[정정공고]"(여러 번 붙음)와 접미어 "(정정공고)" 두 가지다 | 정정본을 새 공고로 만들지 않고 같은 공고에 원천 참조를 더해 공고·칸 id를 유지한다(알림·관심·공유 링크가 끊기지 않게) |
| 같은 공고가 기관 원천(LH)과 청약홈에 이름만 달리 올라온다 | 공고 하나가 원천 참조 여러 개를 가질 수 있게 notice_sources를 둔다 |
| 필드 이름·날짜 형식은 **연계시스템 코드(CCR_CNNT_SYS_DS_CD)**마다 다르다 — 03은 LGDN_ADR·HSH_CNT·"2026.10.13", 02는 LCT_ARA_ADR·SUM_TOT_HSH_CNT·"20261008"·"2028년 07월". 임대·분양으로 갈리지 않는다(10년 공공임대가 02, 공가세대 분양·신혼희망 행복주택이 03) | 정규화 분기 기준을 연계시스템 코드로 두고 원천 코드는 notice_sources.source_params에 남긴다 |
| 주택형 표기가 "59A"·"74.9500A"·"70~80㎡"·"전용59㎡"·"2형"으로 다양하고, 주택형 없이 건물·호수·모집 인원만 오는 공급행도 있다. 금액은 숫자 또는 "공고문 참조"다 | subscription_units에 원문 표기·면적·면적 구간·호수·층·금액(원)·가격 안내를 따로 두고, 주택형이 없는 공급행은 칸의 공급 호수·모집 인원으로 합친다 |
| 단지 상세에 단지 전용면적 범위만 있고 주택형 행이 0건인 공고가 있다(영구임대 DDO_AR "21.78~29.43") | complexes에 전용면적 범위를 두고 면적 필터에 쓴다 |
| 공고의 조회 지역과 행의 지역이 다를 수 있다(인천 공고 안에 경기 부천 건물) | 지역은 행(칸) 단위로 정한다(subscriptions.region_code) |

### 2.2 S1 회원·인증 결정 (2026-11-26)

'사용자 결정'은 2026-11-26에 정했고, '권장안'은 v0.4.1에서 사용자 승인(2026-11-27)으로 확정했다. 정의서·요구사항정의서와 다른 점은 구현 PR에서 계약 차이 문서(/docs/ZIPBODA_api-contract-delta.md)에 적는다.

| # | 항목 | 결정 | 근거 | 상태 |
|---|------|------|------|------|
| S1-1 | 메일·문자 발송 | 발송은 인터페이스 뒤에 두고 지금은 개발용 구현(받는 사람과 내용을 서버 로그에 남김)만 만든다. 실제 업체는 나중에 메일만 붙인다 | 0원 포트폴리오 단계 | 사용자 결정 |
| S1-2 | 휴대폰 인증 | 가입 때 번호만 저장하고 인증하지 않는다(users.phone_verified_at은 비어 있다). 인증 API(API-007)와 phone_verifications는 인증 화면이 생길 때 만든다 | web 가입(AUTH-02)·프로필 수정 화면에 인증 단계가 없다 | 사용자 결정 |
| S1-3 | 소셜 로그인 | 카카오만 만든다. 네이버·구글은 나중이고, social_accounts.provider는 세 값(ITF-011)을 모두 받는다 | 지도용 카카오 앱이 이미 있다 | 사용자 결정 |
| S1-4 | 계정 구조 | users 하나 + 역할(user_roles, 여러 개). 가입하면 CITIZEN을 준다. 운영자·관리자는 시민과 다른 계정에 역할을 준다(초안 D1) | API-008이 roles를 배열로 준다. REQ-AD-001 '별도 계정' | 권장안 |
| S1-5 | 비밀번호 재설정 | 이메일 링크 — 요청하면 메일로 30분짜리 링크를 보내고, 링크에서 새 비밀번호를 정한다(초안 D2). 정의서 API-006·REQ-GU-009의 '휴대폰 본인인증 후 재설정'과 다르다 | web 비밀번호 찾기(AUTH-03)·재설정(AUTH-04)이 이메일 링크다. S1-2로 휴대폰 인증이 없다 | 권장안(web 기준) |
| S1-6 | 개인정보 암호화 | 이름·휴대폰은 앱에서 AES-256-GCM으로 암호화해 `name_enc`·`phone_enc`에 담고, 같은 번호 찾기용으로 HMAC-SHA256 `phone_hash`를 둔다. 이메일은 로그인 키라 평문(초안 §6 규칙 5·D14) | 백엔드 규칙 B14, REQ-NF-006 '저장 시 암호화' | 권장안 |
| S1-7 | 로그인 토큰 | access는 15분 JWT, refresh는 30일 불투명 토큰이고 쓸 때마다 새로 준다(회전). 이미 쓴 토큰이 다시 오면 그 묶음을 모두 폐기한다(여러 탭이 동시에 재발급하는 30초 안은 예외). access에 로그인 묶음 id를 담아 로그아웃(API-004, 정의서대로 본문 없음)이 그 묶음을 폐기한다. 정의서 API-005 응답에 새 `refreshToken`을 더한다 | 토큰 탈취를 알아챌 수 있다 | 권장안 |
| S1-8 | 카카오 첫 로그인 | 두 단계 — 이어진 계정이 없으면 API-003이 계정을 만들지 않고 `isNew=true`와 10분짜리 가입 토큰을 준다. web이 약관 동의를 받아 가입 완료 API(신규)로 보내면 그때 만든다. 카카오 인가 코드는 한 번만 쓸 수 있어 카카오에서 받은 정보를 가입 토큰에 담아 둔다 | REQ-GU-008 '소셜 최초 로그인 시 필수 약관 동의', REQ-CO-009 동의 이력 | 권장안 — web에 약관 단계 필요(미결 18) |
| S1-9 | 같은 이메일 | 카카오 이메일이 다른 회원의 이메일과 같아도 자동으로 잇지 않고 가입 완료를 ERR-004로 막는다(이메일로 로그인하도록 안내). 잇기는 화면이 생기면 로그인한 상태에서 한다 | 남의 카카오 계정으로 기존 계정에 들어가는 길을 막는다 | 권장안 |
| S1-10 | 로그인 잠금 | 연속 5회 틀리면 30분 잠그고, 비밀번호를 재설정하면 푼다 | 정의서 API-002 '실패 5회 시 계정 잠금' — 해제 방법이 없고 관리자 해제 화면도 없다 | 권장안 |
| S1-11 | 약관 버전 | 약관 본문은 web 페이지에 두고 DB에는 종류·버전·필수 여부·시행일·본문 경로만 둔다. 본문을 고치면 행을 고치지 않고 그 시행일로 새 버전을 더한다(종류마다 하루에 하나). 첫 버전은 마이그레이션이 넣는다 — 이용약관은 /terms(페이지 시행일 2026-09-20), 개인정보 수집·이용 동의는 본문이 아직 없다(/privacy는 처리방침이다, 미결 16) | web 가입 화면의 약관 4종(만 14세·이용약관·개인정보·마케팅) | 권장안 |
| S1-12 | 공개 프로필 | web 프로필 수정 항목(닉네임·자기소개·관심 분야)과 사진 주소만 둔다. 공개 아이디(handle)는 커뮤니티(S5)에서, 지역(마이페이지 표시)은 입력 화면이 없어 두지 않는다. 사진 올리기는 media_files와 함께(초안 D4 일부) | web `ProfileEditData`·`MyProfile` | 권장안 |

---

## 3. ERD

```mermaid
erDiagram
  notices ||--o{ notice_sources : "원천 참조(정정본 포함)"
  notices ||--o{ subscriptions : "공고 × 단지"
  complexes |o--o{ subscriptions : "단지가 나온 공고(없으면 공고 단위 칸)"
  complexes ||--o{ complex_aliases : "원천 이름"
  complexes ||--o{ floorplans : "호별 평면도"
  subscriptions ||--o{ subscription_schedules : "종류·대상별 일정"
  subscriptions ||--o{ subscription_units : "공급 주택형"
  sync_runs ||--o{ sync_failures : "실패·경고"

  notices {
    text id PK
    int agency_code "ITF-001, CHECK 1~4"
    text title
    text title_key "정정 표시를 뗀 이름"
    text supply_category "SALE·PUBLIC_RENTAL·PURCHASE_RENTAL"
    text supply_type
    date post_date
    text apply_url
    jsonb attachments
    text source_status
    timestamptz cancelled_at
    text origin "SYNC·MANUAL"
    timestamptz synced_at
    timestamptz created_at
    timestamptz updated_at
  }

  notice_sources {
    text source PK "LH·APPLYHOME·IH·SH_RSS·GH_FILE"
    text source_key PK
    text notice_id FK
    jsonb source_params
    bool is_primary
    jsonb raw_payload
    timestamptz fetched_at
  }

  complexes {
    text id PK
    int agency_code "CHECK 1~4"
    int region_code "ITF-004, CHECK 1~3"
    text name
    text sigungu
    text address
    text address_key "부분 UNIQUE(agency, address_key)"
    float lat
    float lng
    text geocode_status
    int households
    text housing_type
    decimal area_min "9,4"
    decimal area_max "9,4"
    text image_url
    timestamptz created_at
    timestamptz updated_at
  }

  complex_aliases {
    text source PK
    int agency_code PK
    int region_code PK
    text sigungu PK
    text name_key PK
    text complex_id FK
    text method "ADDRESS·NAME·MANUAL"
    timestamptz created_at
  }

  subscriptions {
    text id PK
    text notice_id FK
    text complex_id FK "NULL = 공고 단위 칸"
    text complex_match "ADDRESS·NAME·MANUAL"
    int region_code "ITF-004"
    date apply_start_date
    date apply_end_date
    date winner_date
    date contract_start_date
    date contract_end_date
    text move_in_month "YYYY-MM"
    int supply_units
    int recruit_count
    int application_count
    text supply_note
    timestamptz created_at
    timestamptz updated_at
  }

  subscription_schedules {
    uuid id PK
    text subscription_id FK
    text kind "APPLY·DOC_TARGET·DOC_SUBMIT·VIEWING·WINNER·WINNER_DOC·CONTRACT"
    text label
    date start_date
    date end_date
    time start_time
    time end_time
    text note
    int sort_order
  }

  subscription_units {
    uuid id PK
    text subscription_id FK
    text label
    text size_type "ITF-003"
    text unit_type
    decimal exclusive_area "9,4"
    decimal area_min "9,4"
    decimal area_max "9,4"
    decimal supply_area "9,4"
    text unit_number
    text floor_label
    int total_households
    int supply_households
    int recruit_count
    int application_count
    bigint deposit_won
    bigint monthly_rent_won
    bigint sale_price_won
    text price_note
    text note
    int display_order
  }

  floorplans {
    text id PK
    text complex_id FK
    text floor
    text unit_number
    text unit_type
    decimal exclusive_area "9,4"
    text size_type "ITF-003"
    text image_2d_url
    bool has_3d
    int display_order
    timestamp created_at
    timestamp updated_at
  }

  sync_runs {
    uuid id PK
    text source
    text trigger "SCHEDULE·MANUAL·CLI"
    text status "RUNNING·SUCCEEDED·PARTIAL·FAILED"
    timestamptz started_at
    timestamptz finished_at
    int fetched_count
    int created_count
    int updated_count
    int failed_count
    text error_message
  }

  sync_failures {
    uuid id PK
    uuid sync_run_id FK
    text source
    text source_key
    text stage "FETCH·NORMALIZE·MATCH·GEOCODE·SAVE"
    text level "ERROR·WARNING"
    text error_code
    text error_message
    jsonb payload
    int retry_count
    timestamptz resolved_at
    timestamptz created_at
  }
```

S1 회원·인증(v0.4.1). audit_logs는 회원을 FK로 잇지 않는다(§4.19).

```mermaid
erDiagram
  users ||--o{ user_roles : "역할"
  users ||--o{ social_accounts : "소셜 계정"
  users ||--o{ refresh_tokens : "로그인 토큰"
  users ||--o{ password_reset_tokens : "재설정 링크"
  users ||--o{ user_agreements : "동의 이력"
  terms_versions ||--o{ user_agreements : "약관 버전"

  users {
    text id PK
    text email UK "소문자, 카카오 가입은 null 가능"
    text password_hash "argon2id, 카카오 가입은 null"
    bytea name_enc
    bytea phone_enc
    text phone_hash
    timestamptz phone_verified_at
    text nickname
    text bio
    text_array interests
    text avatar_url
    int failed_login_count
    timestamptz locked_until
    timestamptz last_login_at
  }
  user_roles {
    text user_id PK
    text role PK "CITIZEN·OPERATOR·ADMIN"
    text granted_by FK
    timestamptz granted_at
  }
  social_accounts {
    text id PK
    text user_id FK
    text provider "kakao·naver·google"
    text provider_user_id
    text email
    timestamptz linked_at
  }
  refresh_tokens {
    uuid id PK
    text user_id FK
    uuid family_id
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at
    timestamptz revoked_at
  }
  password_reset_tokens {
    uuid id PK
    text user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at
  }
  terms_versions {
    uuid id PK
    text type "AGE14·TERMS·PRIVACY·MARKETING"
    text version
    boolean required
    date effective_at
  }
  user_agreements {
    bigint id PK
    text user_id FK
    uuid terms_version_id FK
    boolean agreed
    text channel "EMAIL_SIGNUP·KAKAO_SIGNUP"
  }
  audit_logs {
    bigint id PK
    text actor_user_id
    text action
    text target_type
    text target_id
    jsonb changes
    inet ip
  }
```

---

## 4. 테이블 정의

새 테이블의 시각은 timestamptz다. 기존 floorplans의 created_at·updated_at(timestamp, UTC로 저장됨)은 초안 §6 규칙 2대로 S1 마이그레이션(`20261127000000_s1_auth`)에서 UTC로 읽어 timestamptz로 바꿨다. 새 행의 text id는 앱이 uuid v7로 만든다(초안 §6 규칙 1 — notices·complexes·subscriptions는 Prisma `@default(uuid(7))`로 클라이언트가 만들어 DB 기본값은 없다). FK 삭제 동작은 각 표 아래에 적고, FK 열에는 모두 인덱스를 둔다(복합 PK·UNIQUE의 첫 열이면 생략).

### 4.1 notices — 공고

공급기관이 낸 입주자 모집공고 한 건. 정정공고는 별도 행이 아니라 같은 행에 원천 참조를 더한다(§5 규칙 7). 단지·건물은 subscriptions로 잇는다.

| 컬럼 | 타입 | NULL | 설명 | 근거 |
|------|------|:---:|------|------|
| id | text | N | 공고 식별자 | — |
| agency_code | int | N | 공급기관 1 LH · 2 SH · 3 GH · 4 IH | ITF-001 |
| title | text | N | 공고명 원문(우선 원천의 최신 정정본 이름, 정정 표시 포함) | LH PAN_NM, 청약홈 HOUSE_NM |
| title_key | text | N | 정정 묶음을 찾는 이름(§5 규칙 7) | — |
| supply_category | text | N | 수집 분류: SALE · PUBLIC_RENTAL · PURCHASE_RENTAL(§5 규칙 14) | 사용자 결정 2026-10-27 |
| supply_type | text | Y | 원천 공급 유형 이름(행복주택·국민임대·공공분양(신혼희망) 등) | LH AIS_TP_CD_NM, API-011 `supplyType` |
| post_date | date | Y | 공고 게시일 | LH PAN_DT, 청약홈 RCRIT_PBLANC_DE |
| apply_url | text | Y | 공급기관 공고 상세 페이지 | LH DTL_URL, 청약홈 PBLANC_URL, `applyUrl` |
| attachments | jsonb | Y | 공고문 등 첨부 [{name, url, kind}] | LH dsAhflInfo |
| source_status | text | Y | 원천이 표시한 상태(공고중·접수중·접수마감·정정공고중). 참고용 — 상태는 일정으로 계산한다(§5 규칙 2) | LH PAN_SS |
| cancelled_at | timestamptz | Y | 취소 시각. 관리자만 지정한다 | ITF-002 취소, 초안 D8 |
| origin | text | N | SYNC(수집) · MANUAL(관리자 등록) | 초안 §5.2 |
| synced_at | timestamptz | Y | 마지막으로 원천과 맞춘 시각 | — |
| created_at·updated_at | timestamptz | N | 생성·수정 시각 | — |

CHECK: agency_code 1~4, supply_category·origin 값 목록. 인덱스: `(agency_code, title_key, post_date)`(정정 묶음 찾기), `(post_date desc)`. 관리자 수정 보호(locked_fields)·삭제(deleted_at)는 초안 D8대로 관리자 공고 관리(API-110~113)와 함께 더한다.

### 4.2 notice_sources — 공고의 원천 참조

같은 공고가 여러 원천에 있다(LH 공고가 청약홈에도, 정정본이 새 PAN_ID로도). 공고를 원천 키로 다시 찾고 다시 조회하는 데 쓴다.

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| source | text | N | LH · APPLYHOME · IH · SH_RSS · GH_FILE (CHECK) |
| source_key | text | N | 원천 안에서 공고를 가리키는 키. LH `{연계시스템코드}:{PAN_ID}`(PAN_ID 형식이 연계시스템마다 달라 함께 묶는다), 청약홈 `{HOUSE_MANAGE_NO}:{PBLANC_NO}` |
| notice_id | text | N | 공고 |
| source_params | jsonb | Y | 재조회에 필요한 원천 코드. LH {CCR_CNNT_SYS_DS_CD, PAN_ID, SPL_INF_TP_CD, UPP_AIS_TP_CD, AIS_TP_CD, CNP_CD} |
| is_primary | bool | N | 값을 정하는 원천(§5 규칙 12). 공고마다 하나 |
| correction_marks | int | N | 원천 공고명의 정정 표시 수(기본 0, CHECK ≥ 0). 정정 묶음에서 같은 단계가 이미 있으면 다른 공고로 가르고, 우선 원천을 고른다(§5 규칙 7) |
| raw_payload | jsonb | Y | 마지막으로 받은 원천 응답(목록 행·상세·공급정보). 열로 옮기지 않은 원문(정정 사유 CRC_RSN, 공급 안내 원문 등)을 보존해 정규화 규칙을 바꿨을 때 다시 조회하지 않고 다시 처리한다 |
| fetched_at | timestamptz | Y | 마지막 조회 시각 |

PK `(source, source_key)`, 부분 UNIQUE `(notice_id) WHERE is_primary`, 인덱스 `(notice_id)`. FK notice_id → notices: CASCADE(공고와 생명주기가 같다).

### 4.3 complexes — 단지·건물

평면도가 붙는 물리적 단지·건물. 같은 단지가 여러 공고·여러 이름으로 나와도 한 행이다.

| 컬럼 | 타입 | NULL | 설명 | 근거 |
|------|------|:---:|------|------|
| id | text | N | 단지 식별자(시드 9개는 기존 id 유지 — web 3D 자산이 이 id를 쓴다) | — |
| agency_code | int | N | 공급기관 | ITF-001 |
| region_code | int | N | 지역 1 서울 · 2 인천 · 3 경기(§5 규칙 15) | ITF-004 |
| name | text | N | 단지·건물 이름(처음 받은 원천 표기. 다른 표기는 complex_aliases) | LH LCC_NT_NM·BZDT_NM·DNG_HS_ADR·LTR_UNT_NM, 청약홈 HOUSE_NM |
| sigungu | text | Y | 시군구 이름(주소가 없을 때 위치 표시·이름 판별) | LH SGG_NM, 주소의 시군구 |
| address | text | Y | 주소 원문(기본 + 상세). 매입임대 건물은 대부분 원천에 없다 | LH LGDN_ADR·LCT_ARA_ADR·ADR(+상세), 청약홈 HSSPLY_ADRES |
| address_key | text | Y | 같은 단지 판별용 주소(§5 규칙 8) | — |
| lat, lng | float | Y | 지도 좌표. 주소가 없거나 지오코딩에 실패하면 비운다 | API-011/012 |
| geocode_status | text | Y | OK · NOT_FOUND · NO_ADDRESS · MANUAL (CHECK). NULL은 주소가 있는데 아직 지오코딩하지 않은 단지 — 수집기가 채운다(§5 규칙 17) | — |
| households | int | Y | 단지 총 세대수 | LH HSH_CNT·SUM_TOT_HSH_CNT, `households` |
| housing_type | text | Y | 주택 유형(아파트·다가구주택·도시형생활주택 등). 응답에는 내지 않는다(§4.11) | — |
| area_min, area_max | decimal(9,4) | Y | 단지 전용면적 범위(㎡) | LH DDO_AR "21.78~29.43", MIN_MAX_RSDN_DDO_AR |
| image_url | text | Y | 대표 이미지. 이미지 파일만(§5 규칙 16). LH가 주는 보기 페이지 주소는 수집이 실제 사진 주소로 바꾸고, 바꾸기 전에는 응답에 내보내지 않는다 | LH dsSbdAhfl, `image` |
| created_at·updated_at | timestamptz | N | 생성·수정 시각 | — |

CHECK: agency_code 1~4, region_code 1~3, area_min ≤ area_max. 부분 UNIQUE `(agency_code, address_key) WHERE address_key IS NOT NULL`. 인덱스 `(region_code)`, `(lat, lng)`(지도 영역 — 핀 수가 늘면 미결 6에서 GiST로 바꾼다).

### 4.4 complex_aliases — 단지의 원천 이름

원천이 준 단지·건물 이름을 단지에 잇는다. 주소가 없는 행은 이 표로만 단지를 찾는다(§5 규칙 8). 관리자가 이은 연결(시드 단지 포함)도 여기에 남아 다음 수집에서 단지가 새로 생기지 않는다.

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| source | text | N | 원천(notice_sources.source와 같은 값) |
| agency_code, region_code | int | N | 공급기관·지역 |
| sigungu | text | N | 시군구. 원천에 없으면 빈 문자열 |
| name_key | text | N | 이름 판별 키(§5 규칙 8) |
| complex_id | text | N | 단지 |
| method | text | N | ADDRESS(주소가 같아 자동 연결) · NAME(이름으로 처음 만든 단지) · MANUAL(관리자·시드 확인) (CHECK) |
| created_at | timestamptz | N | 생성 시각 |

PK `(source, agency_code, region_code, sigungu, name_key)`, 인덱스 `(complex_id)`. FK complex_id → complexes: CASCADE.

### 4.5 subscriptions — 목록 한 칸(공고 × 단지)

API의 `/api/subscriptions/{id}`가 가리키는 단위. 목록·지도·관심(S3)·알림(S2)이 이 행을 가리킨다.

| 컬럼 | 타입 | NULL | 설명 | 근거 |
|------|------|:---:|------|------|
| id | text | N | 식별자 | API-010/011 `id` |
| notice_id | text | N | 공고 | — |
| complex_id | text | Y | 단지. 비어 있으면 '공고 단위 칸'(단지 정보가 없는 공고) | §5 규칙 6 |
| complex_match | text | Y | 단지를 정한 방법 ADDRESS · NAME · MANUAL(complex_id가 있을 때만). 평면도 노출 기준(§5 규칙 8) | — |
| region_code | int | N | 이 칸의 지역(단지의 지역, 단지가 없으면 공고 조회 지역). 목록 필터용 | §5 규칙 15 |
| apply_start_date | date | Y | 접수 시작 요약 | §5 규칙 2, `applyStartDate` |
| apply_end_date | date | Y | 접수 마감 요약 | `deadline` |
| winner_date | date | Y | 당첨자 발표 요약 | — |
| contract_start_date, contract_end_date | date | Y | 계약 기간 요약 | `contractDate` |
| move_in_month | text | Y | 입주(예정) 시기 YYYY-MM | LH MVIN_XPC_YM, 청약홈 MVN_PREARNGE_YM, `moveIn` |
| supply_units | int | Y | 이번 공급 세대·호수 합(경쟁률 분모) | 주택형 supply_households 합, 매입 LTR_SPL_RMNO |
| recruit_count | int | Y | 모집 인원 | 매입임대 QUP_CNT·CAL_QUP_CNT, `recruitCount` |
| application_count | int | Y | 신청 인원(경쟁률 분자). 주택형이 모두 알 때만 그 합(일부만 더하면 경쟁률이 낮게 나온다) | 청약홈 일반공급 경쟁률 REQ_CNT + 특별공급 신청현황(§5 규칙 18), `applicants` |
| supply_note | text | Y | 공급 안내(예: "금회공급 세대수는 예비자(10배수)가 포함된 세대수") | LH SPL_INF_GUD_FCTS |
| created_at·updated_at | timestamptz | N | 생성·수정 시각 | — |

CHECK: region_code 1~3, complex_match 값 목록, `(complex_id IS NULL) = (complex_match IS NULL)`, apply_start_date ≤ apply_end_date. UNIQUE `(notice_id, complex_id)`, 부분 UNIQUE `(notice_id) WHERE complex_id IS NULL`(공고 단위 칸은 공고당 하나). 인덱스 `(complex_id)`, `(region_code)`, `(apply_end_date)`, `(apply_start_date, apply_end_date)`. FK notice_id → notices·complex_id → complexes: RESTRICT(공고·단지는 지우지 않는다 — 초안 D8).

### 4.6 subscription_schedules — 종류·대상별 일정

원천이 단지·대상(특별공급·1순위·무순위·사전청약당첨자 등)마다 주는 일정을 종류별 행으로 담는다. 상세 화면의 일정과 §5 규칙 2의 요약 날짜 계산에 쓴다.

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 식별자 |
| subscription_id | text | N | 목록 한 칸 |
| kind | text | N | APPLY(청약 접수) · DOC_TARGET(서류제출 대상자 발표) · DOC_SUBMIT(서류 접수) · VIEWING(주택 열람) · WINNER(당첨자 발표) · WINNER_DOC(당첨자 서류 제출) · CONTRACT(계약) (CHECK) |
| label | text | Y | 대상·순위 이름 |
| start_date, end_date | date | Y | 시작·종료 날짜(하루짜리는 같은 값) |
| start_time, end_time | time | Y | 시각(한국 시간). 원천에 시각이 없으면 비운다 |
| note | text | Y | 접수 방법 등 비고(인터넷접수·현장접수) |
| sort_order | int | N | 보여 주는 순서 |

CHECK: start_date ≤ end_date. 인덱스 `(subscription_id, sort_order)`. FK subscription_id → subscriptions: CASCADE.

원천 필드 대응(날짜·시각 우선순위는 §5 규칙 9):

| 종류 | LH 연계 03 (dsSplScdl) | LH 연계 02 (dsSplScdl) | 청약홈 |
|------|------------------------|------------------------|--------|
| APPLY | SBSC_ACP_ST_DT~SBSC_ACP_CLSG_DT, 시각 ACP_DTTM | ACP_DTTM, 대상 HS_SBSC_ACP_TRG_CD_NM | APT: 특별공급(SPSPLY_RCEPT_*)·1순위·2순위 × 해당지역·경기지역·기타지역(GNRL_RNK{1,2}_{CRSPAREA,ETC_GG,ETC_AREA}_*), 무순위·임의공급: 특별공급·일반공급(GNRL_RCEPT_*). 대상별 열이 모두 비거나 전체 접수 기간(RCEPT_*·SUBSCRPT_RCEPT_*)을 다 덮지 못하면 전체 기간도 하나(대상 없음) 더한다 |
| DOC_TARGET | PPR_SBM_OPE_ANC_DT | — | — |
| DOC_SUBMIT | PPR_ACP_ST_DT~PPR_ACP_CLSG_DT | — | — |
| VIEWING | HS_VIE_ST_DT~HS_VIE_ED_DT | — | — |
| WINNER | PZWR_ANC_DT | PZWR_ANC_DT | PRZWNER_PRESNATN_DE |
| WINNER_DOC | — | PZWR_PPR_SBM_ST_DT~PZWR_PPR_SBM_ED_DT | — |
| CONTRACT | CTRT_ST_DT~CTRT_ED_DT | CTRT_ST_DT~CTRT_ED_DT | CNTRCT_CNCLS_BGNDE~CNTRCT_CNCLS_ENDDE |
| 단지 배정 | SBD_LGO_NM(§5 규칙 2) | — | — |
| note | — | RMK | — |

### 4.7 subscription_units — 공급 주택형

| 컬럼 | 타입 | NULL | 설명 | 근거 |
|------|------|:---:|------|------|
| id | uuid | N | 식별자 | — |
| subscription_id | text | N | 목록 한 칸 | — |
| label | text | Y | 주택형 원문 표기("59A"·"74.9500A"·"70~80㎡"·"전용59㎡"·"2형") | LH HTY_NNA·HTY_NM·HTY_DS_NM, 청약홈 HOUSE_TY(앞의 0을 뗌: "059.9000A" → "59.9000A")·오피스텔 TP |
| size_type | text | Y | 주택형(전용면적 정수부). 면적이 구간이거나 없으면 비운다 | ITF-003 |
| unit_type | text | Y | 타입(A·B…) | `units.type` |
| exclusive_area | decimal(9,4) | Y | 전용면적(㎡) | LH DDO_AR·RSDN_DDO_AR, 청약홈 HOUSE_TY의 숫자·오피스텔 EXCLUSE_AR |
| area_min, area_max | decimal(9,4) | Y | 전용면적이 구간으로만 올 때("70~80㎡") | LH HTY_DS_NM |
| supply_area | decimal(9,4) | Y | 공급면적(㎡) | LH SPL_AR, 청약홈 SUPLY_AR |
| unit_number | text | Y | 호수(호별 공급일 때) | LH HO_NO, `units.unit` |
| floor_label | text | Y | 층 | LH VLD_VL_NM, `units.floor` |
| total_households | int | Y | 이 주택형 총세대 | LH HSH_CNT·TOT_HSH_CNT |
| supply_households | int | Y | 이번 공급 세대·호수 | LH NOW_HSH_CNT·SIL_HSH_CNT·LTR_SPL_RMNO·GNR_SPL_RMNO, 청약홈 SUPLY_HSHLDCO+SPSPLY_HSHLDCO |
| recruit_count | int | Y | 모집 인원(예비입주자 포함) | LH QUP_CNT, 리츠는 PZWR_CNT(당첨자수) + CAL_QUP_CNT(예비자수) |
| application_count | int | Y | 신청 인원(청약홈만 채운다 — §5 규칙 12) | 청약홈 일반공급 경쟁률 REQ_CNT(모든 순위·거주지역 합) + 특별공급 신청현황(§5 규칙 18) |
| deposit_won | bigint | Y | 임대보증금(원) | LH LS_GMY, 청약홈 분양전환 가능 임대의 LTTOT_TOP_AMOUNT(만원 → 원, §5 규칙 18) |
| monthly_rent_won | bigint | Y | 월임대료(원) | LH RFE·MM_RFE |
| sale_price_won | bigint | Y | 분양가(원) | LH SIL_AMT, 청약홈 LTTOT_TOP_AMOUNT·오피스텔 SUPLY_AMOUNT(최고 분양가, 만원 → 원) |
| price_note | text | Y | 금액 대신 온 안내("공고문 참조") | — |
| note | text | Y | 신청 대상 안내(가구원 수·성별 등) | LH RQS_HSH_CNT("3~4인 가구")·SX_PP_DS_NM |
| display_order | int | N | 보여 주는 순서 | — |

CHECK: area_min ≤ area_max, 금액 ≥ 0. 인덱스 `(subscription_id, display_order)`. FK subscription_id → subscriptions: CASCADE. 응답 순서는 전용면적(없으면 구간 하한) 오름차순 → 타입 → 호수 순이다. 주택형도 호수도 없는 공급행(매입임대 건물별 DNG_HS_ADR·LTR_SPL_RMNO·QUP_CNT)은 주택형 행을 만들지 않고 칸의 supply_units·recruit_count에 더한다.

### 4.8 floorplans — 호별 평면도

| 컬럼 | 타입 | NULL | 설명 | 근거 |
|------|------|:---:|------|------|
| id | text | N | 도면 식별자. API-031은 도면을 보여 주는 칸(§5 규칙 8) 가운데 목록 마감 임박순 첫 칸을 `subscriptionId`로 함께 준다 | API-011 `floorplans.id`, API-031 |
| complex_id | text | N | 단지·건물. v0.2까지는 공고(subscription_id)에 붙였다 | §2.1 |
| floor | text | Y | 같은 도면을 쓰는 층 범위(예: "2-3") | — |
| unit_number | text | Y | 호수 | — |
| unit_type | text | Y | 타입 | `floorplans.type` |
| exclusive_area | decimal(9,4) | Y | 전용면적(㎡). 매입임대는 소수 넷째 자리까지 있다 | — |
| size_type | text | Y | 주택형 | ITF-003, `floorplans.size` |
| image_2d_url | text | Y | 2D 도면 이미지 | `has2d`, API-011 `floorplans[].image2dUrl`, API-031 `image2dUrl` |
| has_3d | bool | N | 3D 집구경 제공 여부 | `has3d` |
| display_order | int | N | 상세가 보여 주는 순서(첫째가 기본 도면) | — |
| created_at·updated_at | timestamp | N | 생성·수정 시각 | — |

인덱스: `(complex_id, display_order)`. FK complex_id → complexes: RESTRICT(평면도는 손으로 추출한 자산이라 단지 삭제에 딸려 지워지지 않게).

### 4.9 sync_runs — 동기화 실행 이력

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 실행 식별자(= API-114 `jobId`) |
| source | text | N | 원천(notice_sources.source와 같은 값) |
| trigger | text | N | SCHEDULE · MANUAL(관리자) · CLI |
| status | text | N | RUNNING · SUCCEEDED · PARTIAL(일부 실패) · FAILED |
| started_at, finished_at | timestamptz | N·Y | 시작·종료 |
| fetched_count, created_count, updated_count, failed_count | int | N | 상세·공급정보를 받은·새로 만든·우선 원천으로 갱신한 공고 수, 실패한 공고와 목록 조회(LH 지역×유형 조합, 청약홈 갈래) 수. 정정 묶음에 참조만 더한 공고·건너뛴 공고·수집 범위 밖 공고는 실행 요약(CLI 출력)에만 나온다 |
| error_message | text | Y | 실행 전체가 실패한 사유 |

인덱스 `(source, started_at desc)`, 부분 UNIQUE `(source) WHERE status = 'RUNNING'`(같은 원천을 동시에 두 번 돌리지 않게). 실행이 비정상 종료돼 RUNNING으로 남으면 다음 실행이 시작 전에 3시간이 지난 RUNNING을 FAILED로 정리한다 — 예약 실행(SCHEDULE)은 함수가 300초를 넘길 수 없어 10분이 지나면 정리한다(아침 점검 메일 뒤 바로 수동으로 다시 돌릴 수 있게). 살아 있는 실행이 정리되지 않게 수집기는 시간 한도(§5 규칙 17)가 지나면 남은 공고를 다음 실행에 넘기고 끝내며, 그래도 정리된 실행은 끝날 때 결과를 덮어쓰지 않는다(RUNNING일 때만 기록). 예약 실행(SCHEDULE)은 Vercel Cron(`vercel.json`, 함수 지역 싱가포르)이 매일 `GET /api/internal/cron/sync-lh`(UTC 21시대 = 06시대 KST)와 `GET /api/internal/cron/sync-applyhome`(UTC 23시대 = 08시대 KST)를 `Authorization: Bearer <CRON_SECRET>`으로 부른다 — 무료 요금제 Cron은 하루 한 번, 예약한 시간대 안의 아무 때나 돌아 LH가 끝난 뒤 청약홈이 돌도록 한 시간대를 띄운다. 미국 GitHub 실행기에서는 일부 LH 공고가 날마다 10초에 끊겼고 싱가포르에서는 받아졌다(2026-12-29 측정). Cron은 같은 예약을 두 번 부를 수 있다 — 앞의 실행이 아직 돌고 있으면 뒤의 호출은 위 부분 UNIQUE로 409가 되고, 이미 끝났으면 한 번 더 돌지만 바뀐 공고만 받아 해가 없다. 청약홈 예약은 오늘(한국 날짜) LH 수집이 끝났고 FAILED가 아닐 때만 돌고(LH에도 있는 공고가 LH 공고에 이어지게 — 규칙 19), 아니면 돌지 않은 채 FAILED와 까닭을 남긴다. Vercel은 실패를 알리지 않고 빠진 예약을 다시 돌리지 않아, GitHub Actions `sync-check.yml`(매일 09:17·12:17 KST, main만)이 `pnpm sync:check`로 두 원천의 오늘 실행이 없거나 RUNNING·FAILED거나 시간 한도로 넘긴 공고가 있으면(목록 뒤쪽 공고가 날마다 밀리지 않게) 실패해 GitHub 메일로 알린다. PARTIAL은 원천 처리 실패 공고가 늘 있어 알리지 않고, 공개 로그라 error_message 원문은 찍지 않는다. GitHub 예약도 빠지거나 늦을 수 있어 두 번 보며, 공개 저장소는 60일 동안 커밋이 없으면 예약 워크플로가 꺼진다. 수동 실행은 명령(CLI, `pnpm sync:lh` → `pnpm sync:applyhome`, LH를 먼저)이다 — 로컬이나 GitHub Actions `manual-sync.yml`(수동 실행만, main만, 미국 실행기)에서 돌리고, 시간 한도가 길어 모두 다시 받기 같은 긴 작업은 여기서 한다. LH가 실패하면 그 워크플로의 청약홈은 돌지 않는다. 실행이 취소·강제 종료되면 RUNNING으로 남아 3시간 안의 다음 실행은 "이미 돌고 있다"로 끝난다. 관리자 수동 실행(MANUAL, API-114)도 같은 수집기를 부른다. 관리자 실행자(triggered_by)는 회원 테이블(S1)이 생기면 더한다.

### 4.10 sync_failures — 실패·경고와 재처리 큐

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 식별자 |
| sync_run_id | uuid | N | 실행 |
| source, source_key | text | N·Y | 대상 원천 공고(notice_sources.source_key와 같은 값). 공고가 아닌 문제는 접두어로 가른다 — 목록 조회 LH `list:{조회 지역}:{상위 유형}`·청약홈 `list:{갈래}`, 단지 좌표·사진 `complex:{단지 id}`(원천과 상관없는 값이라 어느 원천의 실행이든 좌표를 얻으면 닫는다) |
| stage | text | N | FETCH · NORMALIZE · MATCH(단지·일정·정정 판별) · GEOCODE · SAVE |
| level | text | N | ERROR(공고를 저장하지 못함 — 재처리 대상) · WARNING(저장은 했고 일부 값을 비우거나 추정함 — 확인 대상) |
| error_code, error_message | text | Y | 원인 |
| payload | jsonb | Y | 실패 당시 원천 응답 — 재처리·원인 분석용. 상세를 받지 못했으면 목록 행과 조회 지역(LH `{queryRegion, notice}`, 청약홈 `{kind, detail}`), 받은 뒤 실패했으면 원천 응답 묶음(LH 목록 행·상세·공급정보, 청약홈 상세·주택형·경쟁률·특별공급 신청현황). 남는 칸이 없어 저장하지 않은 공고(NO_LISTING_IN_REGION)·분류표에 없는 공고는 목록 행과 조회 지역(다음 실행이 바뀌었는지 비교한다). 저장한 공고의 경고는 원천 응답이 notice_sources.raw_payload에 있어 비운다 |
| retry_count | int | N | 재시도·재발생 횟수 |
| resolved_at | timestamptz | Y | 해결 시각 |
| created_at | timestamptz | N | 생성 시각 |

부분 UNIQUE NULLS NOT DISTINCT `(source, source_key, stage, error_code) WHERE resolved_at IS NULL`(같은 문제가 수집마다 쌓이지 않고 retry_count만 는다 — sync_run_id는 마지막으로 난 실행으로 바뀐다), 부분 인덱스 `(level, created_at) WHERE resolved_at IS NULL`(관리자 큐). FK sync_run_id → sync_runs: CASCADE. 수집기가 같은 원천 키를 다시 처리했는데 그 문제가 나지 않으면 resolved_at을 채워 닫는다 — 공고는 다시 받아 저장(또는 정규화)했을 때와 목록 행에서 수집 범위 밖으로 바뀌었을 때, 목록은 그 조합의 모든 쪽을 받았을 때, 단지 좌표는 좌표를 얻거나 NOT_FOUND로 판정했을 때. 바뀌지 않아 건너뛴 공고의 경고는 그대로 두고, 목록 게시일 범위를 벗어난 공고와 관리자가 좌표를 고친(MANUAL) 단지의 기록은 관리자 재처리 큐(API-114)에서 닫는다.

### 4.11 API 응답과의 대응

web 화면 모델(/zipboda-web/src/entities/subscription/model/types.ts) 기준이다. 문자열 필드가 NULL 불가인 곳은 빈 문자열 대신 아래 대체값을 준다.

| 응답 필드(API-010/011/012) | 원천 |
|---|---|
| `id` | subscriptions.id |
| `title` | complexes.name. 공고 단위 칸은 notices.title |
| `noticeTitle` | notices.title |
| `agency`·`agencyLabel` | notices.agency_code |
| `supplyType` | notices.supply_type. web 목 데이터는 주택 유형(다가구주택)을 넣었지만 화면 라벨이 '공급 유형'이라 원천 공급 유형을 준다 |
| `region` | subscriptions.region_code |
| `location`(목록)·`address`(상세) | complexes.address → 없으면 '지역 시군구'(complexes.sigungu) → 공고 단위 칸은 지역 이름 |
| `coord` | complexes.lat·lng. 없으면 null(지도 핀 없음) |
| `households` | complexes.households |
| `image` | complexes.image_url |
| `sizes` | 주택형 exclusive_area + 노출되는 평면도(§5 규칙 8)의 exclusive_area(㎡), 중복 제거·오름차순. 구간만 있는 주택형은 넣지 않는다(필터는 §5 규칙 11로 건다) |
| `status`·`deadline`·`dday`·`applyStartDate`·`applyPeriod` | subscriptions 요약 일정 + notices.cancelled_at(§5 규칙 2·3) |
| `applicants`·`competition` | subscriptions.application_count, §5 규칙 5 |
| `moveIn` | subscriptions.move_in_month |
| `contractDate` | subscriptions.contract_start_date(~contract_end_date) |
| `postDate` | notices.post_date |
| `applyUrl` | notices.apply_url |
| `supplyUnits`·`recruitCount` | subscriptions.supply_units·recruit_count |
| `units[]` | subscription_units — `size` = size_type, `type` = unit_type, `label`, `floor` = floor_label, `exclusiveArea` = exclusive_area(구간만 있으면 null), `unitNumber` = unit_number(API 평면도와 같은 이름 — web `unit`으로는 web 매퍼가 바꾼다), `households` = supply_households(없으면 total_households), `price` = 보증금·월임대료·분양가를 읽은 한 줄(없으면 price_note). 값이 없으면 null |
| `floorplans`(상세) | complex_match가 ADDRESS·MANUAL인 칸의 단지 floorplans. NAME이거나 공고 단위 칸이면 빈 배열. `image2dUrl` = image_2d_url |
| API-031 `complexName`·`subscriptionId` | complexes.name. 칸은 그 단지에서 complex_match가 ADDRESS·MANUAL인 subscriptions 가운데 목록 마감 임박순(접수 중 → 접수 예정 → 최근 마감 → 취소·일정 없음) 첫 칸, 없으면 null |
| API-012 `totalCount` | 지도와 같은 조건(영역·좌표 조건 빼고)에 맞는 subscriptions 수 |
| 검색어(API-010 `keyword`, API-095 `q`) | complexes.name·address·sigungu, notices.title·supply_type |

대상별 일정표(subscription_schedules 전체)는 지금 web 화면에 자리가 없어 응답에 넣지 않는다. 화면이 생기면 계약 차이 문서에 더하고 낸다.

### 4.12 users — 회원 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | text | N | 회원 식별자(uuid v7) |
| email | text | Y | 로그인 이메일. 앞뒤 공백을 버리고 소문자로 바꿔 저장한다. 카카오 가입에서 인증된 이메일을 받지 못하면 비운다(다른 회원이 쓰는 이메일이면 가입을 ERR-004로 막는다, 규칙 24) |
| password_hash | text | Y | 비밀번호 argon2id 해시(규칙 20). 카카오로만 가입한 회원은 비어 있다 |
| name_enc | bytea | Y | 이름(가입 화면 '이름') 암호문(규칙 21). 카카오 가입은 실명을 받지 않아 비운다 |
| phone_enc | bytea | Y | 휴대폰 번호(숫자만) 암호문 |
| phone_hash | text | Y | 휴대폰 번호 HMAC — 같은 번호를 찾을 때 쓴다 |
| phone_verified_at | timestamptz | Y | 휴대폰 인증 시각. 인증 화면이 없어 지금은 늘 비어 있다(§2.2 S1-2) |
| nickname | text | Y | 프로필 닉네임. 카카오 가입은 카카오 닉네임으로 채운다 |
| bio | text | Y | 자기소개 |
| interests | text[] | N | 관심 분야(기본 빈 배열). Prisma는 배열 열의 NULL 여부를 비교하지 않아 NOT NULL을 마이그레이션에 직접 둔다 |
| avatar_url | text | Y | 프로필 사진 주소. 지금은 카카오 프로필 사진만 — 직접 올리기는 media_files와 함께 |
| failed_login_count | int | N | 연속 로그인 실패 횟수(기본 0, 로그인에 성공하면 0) |
| locked_until | timestamptz | Y | 로그인 잠금이 풀리는 시각(규칙 22) |
| last_login_at | timestamptz | Y | 마지막 로그인 |
| created_at, updated_at | timestamptz | N | 생성·수정 |

UNIQUE `(email)`(NULL은 여럿 허용), CHECK `email = lower(email)`, CHECK `password_hash IS NULL OR email IS NOT NULL`(비밀번호가 있으면 로그인할 이메일이 있다), CHECK `(phone_enc IS NULL) = (phone_hash IS NULL)`. 인덱스 `(phone_hash)` — 인증하지 않은 번호라 UNIQUE로 두지 않는다(남의 번호를 먼저 넣어 가입을 막을 수 있어서다). 회원은 이메일+비밀번호나 소셜 계정 가운데 하나로 로그인할 수 있어야 한다(앱이 지킨다). 탈퇴(상태·탈퇴 시각)는 탈퇴 API가 생기면 더한다 — 회원 행은 지우지 않는다(초안 §6 규칙 4).

### 4.13 user_roles — 역할 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| user_id | text | N | 회원 |
| role | text | N | CITIZEN · OPERATOR · ADMIN(ITF-012). 비회원(GUEST)은 저장하지 않는다 |
| granted_by | text | Y | 역할을 준 관리자. 가입으로 받은 CITIZEN은 비운다 |
| granted_at | timestamptz | N | 받은 시각 |

PK `(user_id, role)`, CHECK role. FK user_id·granted_by → users(RESTRICT), 인덱스 `(granted_by)`.

### 4.14 social_accounts — 소셜 계정 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | text | N | 식별자(uuid v7) |
| user_id | text | N | 회원 |
| provider | text | N | kakao · naver · google(ITF-011). 지금은 kakao만 쓴다(§2.2 S1-3) |
| provider_user_id | text | N | 제공자의 회원 번호(카카오 회원번호) |
| email | text | Y | 제공자가 준 이메일(참고용 — 로그인 키가 아니다) |
| linked_at | timestamptz | N | 이은 시각 |

UNIQUE `(provider, provider_user_id)`, UNIQUE `(user_id, provider)`, CHECK provider. FK user_id → users(RESTRICT).

### 4.15 refresh_tokens — 로그인 토큰 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 식별자 |
| user_id | text | N | 회원 |
| family_id | uuid | N | 한 번의 로그인에서 회전으로 이어진 토큰 묶음 |
| token_hash | text | N | 토큰의 SHA-256. 원문은 저장하지 않는다 |
| expires_at | timestamptz | N | 만료(발급 + 30일) |
| used_at | timestamptz | Y | 재발급에 쓴 시각(규칙 23) |
| revoked_at | timestamptz | Y | 로그아웃·재사용 감지로 폐기한 시각 |
| user_agent | text | Y | 발급 요청의 User-Agent |
| created_ip | inet | Y | 발급 요청 IP |
| created_at | timestamptz | N | 발급 |

UNIQUE `(token_hash)`, 인덱스 `(family_id)`·`(user_id)`. FK user_id → users(CASCADE — 토큰은 회원과 생명주기가 같다).

### 4.16 password_reset_tokens — 비밀번호 재설정 링크 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 식별자 |
| user_id | text | N | 회원 |
| token_hash | text | N | 링크 토큰의 SHA-256 |
| expires_at | timestamptz | N | 만료(발급 + 30분) |
| used_at | timestamptz | Y | 쓴 시각 — 한 번만 쓴다 |
| created_at | timestamptz | N | 발급 |

UNIQUE `(token_hash)`, 인덱스 `(user_id, created_at desc)`(요청 횟수 제한). FK user_id → users(CASCADE).

### 4.17 terms_versions — 약관 버전 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | uuid | N | 식별자 |
| type | text | N | AGE14(만 14세 이상) · TERMS(이용약관) · PRIVACY(개인정보 수집·이용) · MARKETING(마케팅 수신) — web 가입 화면의 4종 |
| version | text | N | 버전 이름(예 `v1`) |
| required | boolean | N | 필수 여부(MARKETING만 선택) |
| effective_at | date | N | 시행일(한국 날짜). 종류마다 하루에 하나 |
| content_path | text | Y | 본문이 있는 web 경로. 지금은 TERMS의 `/terms`뿐이고, 본문이 없는 종류(AGE14·PRIVACY·MARKETING)는 비운다 |
| created_at | timestamptz | N | 생성 |

UNIQUE `(type, version)`, UNIQUE `(type, effective_at)`(시행 중인 버전이 하나로 정해지게, 규칙 26), CHECK type. 첫 버전 4행은 마이그레이션이 넣는다(§2.2 S1-11). 본문을 고치면 행을 고치지 않고 새 버전을 더한다 — 옛 동의가 가리키는 버전이 바뀌지 않게.

### 4.18 user_agreements — 약관 동의 이력 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | bigint(bigserial) | N | 식별자 — Prisma가 identity 열을 만들지 못해 bigserial이다 |
| user_id | text | N | 회원 |
| terms_version_id | uuid | N | 동의한 약관 버전 |
| agreed | boolean | N | 동의(true)·거부(false). 마케팅 수신을 바꾸면 행을 더한다 |
| channel | text | N | 동의 경로 — EMAIL_SIGNUP · KAKAO_SIGNUP. 마케팅 수신 설정 화면이 생기면 값을 더한다 |
| created_at | timestamptz | N | 동의 시각 |

append-only(규칙 26). 인덱스 `(user_id, terms_version_id, created_at desc)`, `(terms_version_id)`, CHECK channel. FK user_id → users·terms_version_id → terms_versions(RESTRICT).

### 4.19 audit_logs — 감사 로그 (S1)

| 컬럼 | 타입 | NULL | 설명 |
|------|------|:---:|------|
| id | bigint(bigserial) | N | 식별자 — Prisma가 identity 열을 만들지 못해 bigserial이다 |
| actor_user_id | text | Y | 행동한 회원. 회원을 모르는 로그인 실패는 비운다 |
| actor_role | text | Y | 행동 당시 가장 높은 역할 |
| action | text | N | S1: SIGNUP · LOGIN · LOGIN_FAILED · LOGIN_LOCKED · LOGOUT · TOKEN_REUSE · PASSWORD_RESET_REQUESTED · PASSWORD_RESET · PROFILE_UPDATED. 관리자 행동은 관리자 인증 PR에서 더한다 |
| target_type, target_id | text | Y | 대상(예 `user`·회원 id) |
| changes | jsonb | Y | 바뀐 항목 이름. 비밀번호·토큰·개인정보 값은 넣지 않는다 |
| ip | inet | Y | 요청 IP |
| user_agent | text | Y | 요청 User-Agent |
| request_id | text | Y | 요청 식별자 |
| created_at | timestamptz | N | 기록 시각 |

append-only(규칙 26). actor_user_id는 FK를 걸지 않는다 — 회원 행은 지우지 않고, FK의 동작이 append-only와 부딪히지 않게(초안 §5.9). 인덱스 `(actor_user_id, created_at desc)`, `(action, created_at desc)`. 없는 이메일로 실패한 로그인은 입력한 이메일을 남기지 않는다(아무 문자열이나 개인정보가 쌓이지 않게) — IP만 남긴다. 보존 기간과 파티션은 미결 17.

### 4.20 S1 API와의 대응

| API·필드 | 원천 |
|---|---|
| API-001 `name`·`email`·`password`·`phone`·`agreements` | users.name_enc·email·password_hash·phone_enc·phone_hash, user_roles(CITIZEN), user_agreements(EMAIL_SIGNUP) |
| API-002·005 `accessToken`·`refreshToken`, API-004 | JWT(회원 id·역할·로그인 묶음 id), refresh_tokens |
| API-003(카카오)·가입 완료(신규) | social_accounts(kakao, 카카오 회원번호). 카카오 닉네임 → nickname, 프로필 사진 → avatar_url, 이메일 → social_accounts.email(인증된 이메일이고 다른 회원이 쓰지 않으면 users.email에도), user_agreements(KAKAO_SIGNUP) |
| API-008 `user`·`roles` | users, user_roles |
| API-090·091 `name`·`email`·`phone`·`verified`·닉네임·자기소개·관심 분야·사진 | users(`verified` = phone_verified_at이 있음). `notifications{}`는 알림 설정(S2, 초안 D7) |
| 비밀번호 재설정 요청·확정(API-006 바뀜) | password_reset_tokens |

---

## 5. 저장 규칙

1. **코드값은 정의서 값 그대로 저장**한다. ITF-001·ITF-004는 정수로 저장하고 DB CHECK 제약(공급기관 1~4, 지역 1~3)으로 범위를 강제한다. 정의서 코드가 바뀌면 마이그레이션을 함께 낸다.
2. **공고 상태(ITF-002)는 저장하지 않고 칸의 요약 일정으로 계산**한다.
   - 요약 일정: apply_start_date = APPLY 일정의 가장 이른 시작, apply_end_date = APPLY 일정의 가장 늦은 종료, winner_date = 가장 이른 WINNER, contract_start_date·contract_end_date = CONTRACT의 가장 이른 시작·가장 늦은 종료.
   - 접수예정·접수중·마감은 apply_start_date·apply_end_date와 오늘 날짜로 정하고, 취소는 notices.cancelled_at으로 정한다. APPLY 일정이 없으면 상태를 비운다(null).
   - 일정의 단지 배정: 원천 일정에 단지 이름(SBD_LGO_NM)이 비어 있으면 공고의 모든 칸에 넣고, 있으면 규칙 8의 이름 키가 같은 단지의 칸에만 넣는다. 맞는 칸이 없으면 모든 칸에 넣고 WARNING(MATCH)으로 남긴다.
3. **날짜 계산 기준은 한국 날짜(Asia/Seoul)**다. 서버 시간대와 관계없이 D-day·마감이 한국 날짜로 바뀐다.
4. **주택형(ITF-003)은 전용면적의 정수부**다(59.98㎡ → "59"). 전용면적이 구간으로만 오면 주택형을 비운다.
5. **경쟁률**은 저장하지 않고 `application_count ÷ supply_units`로 계산한다(나누어떨어지면 정수, 아니면 소수 한 자리). 신청 인원이 없으면 비운다. 공급 안내(supply_note)에 예비자 포함 세대수라고 적힌 공고는 분모가 실제 공급보다 크다 — 지금은 신청 인원이 청약홈(분양)에서만 와서 겹치지 않지만, 겹치면 미결 7에서 다시 본다.
6. **목록에 올리는 칸**: 수집한 공고의 모든 칸을 올린다. 평면도가 없어도 올린다(사용자 결정 2026-10-27 — v0.2의 '평면도 있는 공고만' 규칙 폐지). 단지·건물 정보가 하나도 없는 공고는 공고 단위 칸 하나(complex_id NULL)로 올린다. 이름에 지역만 적힌 일반명 공급행·단지 행(규칙 8)도 주소가 없으면 어느 건물인지 몰라 공고 단위 칸에 담는다. 수집 범위 밖 유형(규칙 14)은 저장하지 않는다.
7. **정정공고는 같은 공고로 합친다.**
   - title_key: 공고명에서 접두어 "[정정공고]"(여러 번 붙을 수 있다)와 접미어 "(정정공고)"를 떼고, 앞뒤 공백을 버리고 연속 공백을 하나로 줄인 값.
   - 새로 받은 원천 공고와 기관·title_key·게시일(PAN_DT)이 같은 수집 공고(origin = SYNC)가 이미 있으면 새 공고를 만들지 않고 그 공고에 원천 참조(notice_sources)를 더한다. 이름이 같아도 게시일이 다르면 다른 차수다(예: 서울번동3 행복주택 2025·2026년 모집).
   - **정정본**(정정 표시 1 이상)은 정정 단계가 겹쳐도 그 묶음에 더한다. LH는 정정을 거듭해도 "[정정공고]"를 한 번만 붙이는 경우가 있다 — 2026-11-18 개발 DB 8묶음이 원 공고 + 같은 단계 정정 2~3건이었고, 마감일·지역·공급 유형·칸이 같고 정정 게시일(PAN_NT_ST_DT)·공고번호만 늘어났다. 같은 단계를 다른 공고로 두면 목록에 같은 공고가 여러 번 나온다. 단, 같은 원천의 같은 정정 단계가 이미 있는 묶음에는 공급 분류·유형이 같을 때만 더한다 — 같은 날 같은 이름에 공급 유형만 다른 두 정정본이 서로 칸을 지우지 않게(WARNING(MATCH, SAME_TITLE_NOT_CORRECTION)). 공급 유형 글자는 원천마다 달라(LH '국민임대' · 청약홈 'APT·국민·분양주택') 이 원천이 우선 원천인 묶음에서만 유형 글자를 견준다.
   - **원 공고**(정정 표시 0)는 같은 원천의 원 공고가 이미 있는 묶음에 들지 않는다 — 같은 날 같은 이름의 원 공고 둘은 다른 공고다. 묶지 않고 새 공고로 두며 WARNING(MATCH, SAME_TITLE_NOT_CORRECTION)을 남긴다. 묶으면 한쪽이 다른 쪽의 칸을 지운다(PR 2b 독립 리뷰가 확인한 실패). 관리자 등록 공고(MANUAL)는 묶음 후보가 아니다.
   - 묶음 안에서 정정 표시가 가장 많은(같으면 공고번호가 큰) 원천을 우선 원천(is_primary)으로 두고, 공고명·일정·단지·주택형을 그 원천 값으로 다시 쓴다. 공고·칸 id는 그대로라 알림·관심·공유 링크가 정정본을 가리킨다. 우선 원천이 아닌 원천(정정본보다 늦게 받은 원 공고 등)은 참조만 더하고 공고 값을 바꾸지 않는다. 원천끼리의 순위는 규칙 12(기관 원천 → 원천마다 저장한 정정 표시 수 → 원천 키).
   - 들 수 있는 묶음이 둘 이상이면 어느 쪽인지 몰라 합치지 않고 새 공고로 두며 WARNING(MATCH, CORRECTION_AMBIGUOUS)으로 남긴다. 게시일이 없는 공고는 묶지 않는다(이름만 같은 다른 공고를 합치지 않게). 이 두 경고는 그 원천을 다시 받으면 자기 원천 키로 공고를 찾아 다시 나지 않아 닫힌다 — 갈라진 공고는 경고가 아니라 아래 바로잡기로 정리한다.
   - **처리 순서**: 수집(LH·청약홈)은 정정 표시를 뗀 공고명이 같은 공고를 한 일꾼이 원 공고 → 정정 단계 → 공고번호 순으로 차례로 저장한다(`sync-run-steps.ts` correctionBatchesOf). 게시일은 보지 않고 넉넉히 묶어 차례로 저장할 뿐이고, 같은 공고인지는 저장할 때 위 규칙으로 가린다. 시간 한도는 묶음 사이에서만 본다(시작한 묶음은 끝까지 저장). LH 목록은 최신순이라 정정본이 먼저 오고, 일꾼 넷이 동시에 저장하면 어느 원천이 먼저 저장되느냐에 따라 묶음이 갈렸다(같은 원천 응답을 다시 저장하면 공고 410·411건). 한 실행 안에서 정정 묶음은 늘 같은 결과다. 여러 실행에 걸쳐 정정본이 원 공고보다 먼저 들어오면(수집 기간 경계) 원 공고 둘·정정본 하나 같은 드문 경우의 결과는 받는 순서를 따른다.
   - **바로잡기**(2026-11-18, 개발 DB): 규칙을 바꾸기 전 갈라진 8묶음(공고 24건)을 저장해 둔 원천 응답으로 새 규칙·처리 순서대로 다시 저장해 8건으로 합쳤다 — 공고 443 → 427, 칸 수 그대로, 묶음마다 마지막 정정이 우선 원천. 이어진 실제 수집(새 공고 4건)에서 같은 키 공고 중복 0. 다른 DB(규칙을 바꾸기 전 수집한 DB)는 같은 원천·기관·title_key·게시일에 수집 공고가 둘 이상인 묶음을 찾아, 그 공고들을 지우고(칸 subscriptions → 공고 notices 순, 원천 참조는 함께 지워진다) 그 게시일 범위를 `pnpm sync:lh --from=YYYYMMDD --to=YYYYMMDD --full`로 다시 받는다. 공고 id가 바뀌므로 관심·알림이 공고를 가리키기 전에만 이렇게 한다.
8. **단지 판별**(공급행·단지 행 하나를 단지에 잇는 순서):
   - ① 주소가 있으면 address_key로 같은 기관 단지를 찾고, 없으면 새로 만든다(complex_match = ADDRESS). address_key = 시도·시군구·도로명(또는 법정동)·건물 본번-부번까지. 괄호 안 참고 항목, '일원', 쉼표 뒤 상세주소, 동·호·층, 공백 차이는 버리고, 지번의 '번지'를 떼며 '산 12'는 '산12'로 붙인다(예: "서울특별시 노원구 공릉동 240-1 일원 (서울공릉 신혼희망타운)" → "서울특별시 노원구 공릉동 240-1").
   - ② 주소가 없으면 complex_aliases에서 (원천, 기관, 지역, 시군구, name_key)로 찾는다. 별칭이 MANUAL이면 complex_match = MANUAL, 아니면 NAME이다.
   - ③ 별칭도 없으면 새 단지와 별칭(method = NAME)을 만든다(complex_match = NAME). 주소가 없는 이름으로는 주소가 있는 기존 단지에 자동으로 잇지 않는다.
   - name_key: 이름에서 앞뒤 공백을 버리고 연속 공백을 하나로 줄인 값. **완전히 같을 때만** 같은 이름이다 — '강서화곡동'과 '강서화곡동(…)'처럼 앞부분만 같은 이름이 실제로 있다.
   - 주소로 판별한 행도 이름이 일반명이 아니면 별칭(method = ADDRESS)을 남긴다. 그래서 다음에 같은 이름이 주소 없이 오면 같은 단지를 찾는다. 그 이름의 별칭이 이미 다른 단지를 가리키면 이 칸은 주소를 따르고 별칭은 그대로 두며 WARNING(MATCH, ALIAS_ADDRESS_CONFLICT)을 남긴다.
   - 주소가 있어도 판별 키를 만들지 못하면(블록 주소 등): 호별 주소에서 지어낸 이름(별칭으로 남기지 않는 이름)은 주소 원문이 같은 단지로 찾고 별칭을 만들지 않는다 — 같은 이름의 다른 건물이 붙지 않게. 원천이 준 단지 이름이면 ②·③처럼 별칭으로 찾는다. 어느 쪽이든 같은 공고를 다시 받을 때 단지가 새로 생기지 않는다.
   - 일반명(지역만 적은 이름 — `매입다가구(경기부천시)`처럼 '매입' 유형명 + 괄호 지역)으로는 별칭을 만들지 않는다. 주소가 있으면 ①, 없으면 규칙 6의 공고 단위 칸으로 간다. 일반명 패턴은 수집기 코드에 목록으로 두고, 처음 보는 패턴이 의심되면 WARNING(MATCH)으로 남긴다.
   - **평면도는 complex_match가 ADDRESS·MANUAL인 칸에만 보여 준다.** 이름으로만 이은 단지는 같은 이름의 다른 건물일 수 있어서다. 관리자가 확인하면 별칭을 MANUAL로 바꾸고, 그 별칭으로 이은 칸의 complex_match도 MANUAL로 바꾼다.
   - 원천마다 이름 표기가 다른 단지(LH와 청약홈)는 주소로 합쳐지지 않으면 관리자가 별칭을 잇는다.
   - 한 공고 안에서 두 단지 행이 같은 단지로 판별되면(주소 키가 같은 '등촌주공1,2단지' 등) 한 칸으로 합친다 — UNIQUE(notice_id, complex_id). 정규화가 주소 키로 먼저 합치고, 저장 단계는 판별한 단지 id로 한 번 더 합친다.
9. **날짜·시각 정규화**
   - 형식: "2026.10.13"·"20261008"·"2026-10-23" → date, "2028년 07월"·"2027.02"·"202812" → YYYY-MM, 접수 시각 "2026.09.28 10:00 ~ 2026.09.30 16:10" → 날짜와 time(한국 시간).
   - 연계 03의 APPLY 날짜는 SBSC_ACP_ST_DT·SBSC_ACP_CLSG_DT를 기준으로 한다. ACP_DTTM의 시각은 그 날짜와 같은 날일 때만 담는다. 날짜가 다르면 시각을 비우고 WARNING(NORMALIZE)으로 남긴다(예: 마감 2025.09.17 ↔ ACP_DTTM 2025.09.16 16:00 → 마감일은 09.17, 마감 시각 없음).
   - 연계 02는 SBSC_ACP_*가 없어 ACP_DTTM에서 날짜·시각을 모두 읽는다.
   - ACP_DTTM이 "~"뿐이면 시각을 비운다.
   - 읽지 못한 값은 비우고 WARNING(NORMALIZE)으로 남긴다. 공고는 저장한다.
   - LH가 '정해지지 않음'을 날짜·연월 칸에 적는 자리 표시값은 읽지 못한 값이 아니라 미정이라 경고 없이 비운다 — 연도가 0000·0001·2999·9999이고 나머지가 숫자·구분자뿐인 값(계약 시작·끝 CTRT_ST_DT·CTRT_ED_DT "9999.12.31"·"99991231", 입주 예정 MVIN_XPC_YM "0000.01"·"0001.01"·"2999.01"·"0000. 0"). 2026-11-10 첫 실제 수집의 날짜 경고 16건이 모두 이 칸의 이 값이었다. 다른 칸(접수·당첨자 발표 등)에 오면 처음 보는 값이라 그대로 경고로 남긴다. 청약홈은 이런 값이 확인되지 않아 적용하지 않는다.
10. **금액 정규화**: 원 단위 정수로 담는다(청약홈 분양가는 만원 → 원). 숫자가 아니면("공고문 참조") 금액을 비우고 price_note에 원문을 둔다.
11. **면적 구간 필터**(min ≤ 면적 < max, max가 없는 구간은 상한 없음): 한 칸이 구간에 들어가는 조건은 다음 중 하나다.
    - ① 주택형 전용면적이 구간 안에 있다.
    - ② 주택형 면적 구간(area_min~area_max)이 필터 구간과 겹친다(area_min < max 그리고 area_max ≥ min).
    - ③ 노출되는 평면도(규칙 8)의 전용면적이 구간 안에 있다.
    - ④ 칸에 면적을 아는 주택형(전용면적이나 면적 구간이 있는 행)이 없을 때, 단지 면적 범위(complexes.area_min~area_max)가 필터 구간과 겹친다. 주택형 행이 없을 때뿐 아니라 '2형'처럼 면적을 모르는 주택형만 있을 때도 그렇다 — 그런 주택형으로는 ①·②가 어떤 구간도 판정하지 못한다(v0.3.16, 미결 15).
    - 필터 선택지(있는 구간만 보여 주기)도 같은 조건으로, 목록에 올라가는 칸에 대해서만 확인한다.
12. **원천끼리 값이 다를 때**: 값마다 정하는 원천이 있다.
    | 값 | 정하는 원천 |
    |----|-------------|
    | 공고명·유형·게시일·첨부·원천 상태·단지·일정·주택형(면적·세대·금액)·공급 안내 | 공고의 우선 원천(is_primary). 기관 원천(LH·IH 등)이 있으면 기관 원천의 최신 정정본, 없으면 청약홈 |
    | 신청 인원(칸·주택형의 application_count) | 청약홈. 그 값을 정하는 원천이 준 때만 쓰고, 같은 원천이 칸을 다시 써도 지우지 않는다. 청약홈이 보조 원천인 공고(LH 공공분양 등)는 칸·주택형이 기관 원천 것이라 옮기지 않고, 청약홈에 신청 인원이 있으면 WARNING(MATCH, APPLICATION_COUNT_NOT_APPLIED)으로 남긴다 — 실데이터에서 이런 공고는 청약홈 경쟁률이 없다(기관이 직접 접수, LH API에도 있는 민간참여형 창릉 우미 린 포함). 청약홈으로 먼저 만든 공고를 신청 인원을 정하지 않는 원천(LH)이 넘겨받으면, 칸·주택형이 그 원천 것으로 바뀌어 공급 세대와 범위가 어긋나므로 그 공고의 신청 인원을 비운다 |
    | 단지 좌표·지오코딩 상태 | 수집기의 지오코딩(관리자가 고치면 MANUAL) |
13. **수집은 자기가 정하는 값만 덮어쓴다.**
    - 우선 원천을 다시 받으면 규칙 12에서 그 원천이 정하는 값을 원천 값으로 바꾼다. 칸은 같은 단지면 id를 그대로 두고 값을 바꾸며(관심·알림이 가리킨다), 일정은 지우고 다시 만든다. 주택형은 (label, exclusive_area, unit_number)가 같은 행을 갱신하고, 없어진 행만 지운다 — 청약홈이 채운 신청 인원을 잃지 않게.
    - 단지는 여러 공고·원천이 함께 쓰는 행이라 이미 있는 단지는 비어 있는 값(시군구·세대수·면적 범위·대표 이미지)만 채운다. 시드·관리자·다른 공고가 넣은 값을 덮어쓰지 않고, 주소·판별 키는 단지를 만들 때만 정한다.
    - 공고 한 건은 한 트랜잭션으로 저장한다. 원천이 다르면 수집이 동시에 돌 수 있어, 같은 공고·원천 키·단지(주소 키·별칭 키)를 동시에 만들지 않게 트랜잭션을 시작하자마자 그 키들의 트랜잭션 잠금(pg_advisory_xact_lock)을 정렬한 순서로 잡는다 — 부분 UNIQUE 위반으로 공고 저장 전체가 롤백되거나 교착이 생기지 않게. 원천이 다른 같은 공고(규칙 19)는 이름이 달라 정정 묶음 키로 겹치지 않으므로 기관·게시일·지구·블록 키도 함께 잡는다(같은 날 공고 전체가 아니라 현장이 겹치는 공고끼리만 기다린다). 잠금 대기는 30초(lock_timeout)까지만 하고 트랜잭션 전체는 20분 안에 끝낸다(매일 수집은 미국의 GitHub 실행기에서 싱가포르 Neon까지 쿼리마다 200~300ms를 왕복해, 칸이 수백 개인 매입임대 공고는 쿼리가 3천 번 가까이라 저장에 10~15분이 걸린다). 남는 드문 경합(이름이 바뀐 재수집 등)은 DB가 감지해 한쪽만 실패시키고 수집기가 다시 시도한다.
    - 원천에서 사라진 단지의 칸은 지운다. S3에서 관심·알림이 칸을 가리키게 되면 soft delete로 바꿀지 그때 정한다(미결 11).
    - 원천 응답을 믿을 수 없으면 그 공고는 건드리지 않고 ERROR(FETCH)로 남긴다 — 응답 머리(resHeader.SS_CODE)가 'Y'가 아니거나, 상세에 일정 목록(dsSplScdl)이 없는 경우. 빈 응답을 '단지 없음'으로 읽어 기존 칸을 지우지 않게 하려는 것이다.
    - 관리자가 고친 값을 보호하는 notices.locked_fields는 관리자 공고 관리(API-110~113)와 함께 더한다.
14. **수집 분류**(LH 상위 유형 UPP_AIS_TP_CD + 공급 유형 AIS_TP_CD 두 자리 → supply_category). 세 자리 숫자(050·062·1315 등)는 공급정보 유형 SPL_INF_TP_CD로 분류 기준이 아니다(2026-11-06 서울·인천·경기 공고 1,110건으로 확인). 표에 없는 조합은 저장하지 않고 WARNING(NORMALIZE)으로 남겨 표를 늘린다.
    | 상위 유형 | 공급 유형 | 분류 |
    |-----------|-----------|------|
    | 05 분양주택 | 05 분양주택(공공분양 050, 공가세대 일반공급·일반매각 051) | SALE |
    | 39 공공분양(신혼희망) | 39 공공분양(신혼희망) | SALE |
    | 39 공공분양(신혼희망) | 42 행복주택(신혼희망) | PUBLIC_RENTAL |
    | 06 임대주택 | 07 국민임대, 08 공공임대(10년·50년), 09 영구임대, 10 행복주택, 48 통합공공임대, 52 6년 공공임대 | PUBLIC_RENTAL |
    | 13 주거복지 | 26 매입임대(청년·신혼·다자녀·기숙사형·리츠·든든전세·지역 매입임대) | PURCHASE_RENTAL. 든든전세(LH가 매입한 주택의 전세형 공급, 분양전환형·비분양전환형 모두)도 넣는다 — 집주인에게 빌리는 전세임대(13-17)와 다른 유형이다(사용자 결정 2026-11-11). 단, 공고명에 '운영기관'이 있으면 제외 — 공동생활가정 운영기관 모집이 청년 특화형 입주자 모집과 같은 공급정보 유형(135)을 써서 코드로는 못 가른다 |
    | 06 임대주택 | 40 가정어린이집 | 제외(운영자 모집) |
    | 13 주거복지 | 17 전세임대, 36·37 집주인임대 | 제외 |
    | 그 외 | 상가·토지 등(지금 조회하는 상위 유형 05·06·13·39 밖) | 제외 |
15. **지역은 행 단위로 정한다**: 단지 주소의 시도, 없으면 공급행의 시도 이름(SGG_NM·CNP_NM·SBD_CNP_NM), 그것도 없으면 공고를 조회한 지역(CNP_CD)이다. 서울·인천·경기 밖 시도의 행은 저장하지 않고 WARNING(NORMALIZE)으로 남긴다 — 그 단지를 가리키는 공급행·일정도 다른 칸에 붙이지 않고 버린다. 공고의 나머지 행은 저장하고, 남는 칸이 없으면 공고를 저장하지 않는다. 값이 시도 이름이 아니면('서울지역본부 전세임대') 건너뛰지 않고 조회 지역으로 두며 WARNING(UNKNOWN_SIDO)을 남긴다. 같은 공고(원천 키)가 여러 조회 지역에 나오면 수집기는 한 번만 처리하고 조회 지역을 고정한다(서울 → 인천 → 경기 중 처음 나온 지역) — 실행마다 공고 단위 칸의 지역이 바뀌지 않게.
16. **대표 이미지**: 단지 첨부(dsSbdAhfl) 중 이미지 파일(jpg·jpeg·png·webp)만 image_url로 쓴다. 단지조감도라도 PDF면 attachments에만 둔다.
    - **보기 페이지 → 사진 주소**: 첨부의 AHFL_URL은 사진 파일이 아니라 사진 한 장을 감싼 보기 페이지(`https://apply.lh.or.kr/lhapply/lhImageView2.do?fileid=…`, HTML)라 `<img>`로 그리면 깨진다. LH 수집은 공고를 모두 저장한 뒤 image_url이 보기 페이지인 단지를 실행당 500곳까지(오래된 순, 지난 실행에서 실패한 단지는 뒤로) 읽어, 페이지 `<img>`의 src 속성(onerror 안의 `this.src`는 아님)이 청약센터 `/upload/` 아래 이미지 파일(jpg·jpeg·png·webp, https)이면 그 주소로 바꾼다(`lh/lh-complex-images.ts`). 읽는 사이 image_url이 바뀌었으면 덮지 않는다.
    - **사진 없음**: LH는 없는 파일에도 200으로 `<img src="" onerror="this.src='…noImg.gif'">`를 준다 — 이 모양(빈 src)일 때만 image_url을 비우고 WARNING(FETCH, `complex:{단지 id}`, IMAGE_NOT_IN_PAGE)을 남기며 같은 단지의 다른 FETCH 경고는 닫는다. 그 공고를 다시 받으면 원천이 비어 있는 단지 사진을 보기 주소로 다시 채워 한 번 더 확인한다(경고는 한 줄, retry_count만 오른다).
    - **실패**: 페이지를 받지 못했거나(HTTP_xxx·NETWORK·다른 페이지로 넘김 REDIRECTED) 모양을 모르는 페이지(오류·점검 화면 — IMAGE_PAGE_UNEXPECTED)면 사진 없음으로 단정하지 않고 보기 주소를 남겨 다음 실행이 다시 시도한다(WARNING). 연달아 5번 실패하면 남은 단지는 다음 실행에 넘기고, 사진 단계는 따로 10분 상한이 있다(뒤의 좌표 단계가 실행 시간 한도를 빼앗기지 않게). 바꾼 사진 주소는 원천이 다시 보기 주소를 줘도 덮지 않는다(단지 사진은 비어 있을 때만 채운다).
    - **응답**: 아직 바꾸지 못한 보기 주소는 응답의 `imageUrl`(목록·상세, 목록 칸 모양의 지도 핀 포함)에 내보내지 않는다(null).
    - **첫 실행**(2026-11-12, 개발 DB): 보기 페이지 409곳을 모두 바꿨다(실패 0).
17. **수집 실행**(LH `lh/lh-sync-runner.ts`·청약홈 `applyhome/applyhome-sync-runner.ts`, 함께 쓰는 단계는 `sync-run-steps.ts`). 아래는 LH 기준이고 청약홈이 다른 점은 맨 끝에 적는다. LH API 3종은 API마다 하루 1만 건·초당 30건이라 상세·공급정보를 아껴 부른다.
    - **목록**: 조회 지역(서울 11 → 인천 28 → 경기 41) × 상위 유형(05·06·13·39)마다 공고 게시일 범위로 쪽(100건)을 끝까지 받는다. 같은 원천 키는 한 번만 둔다. 조합 하나가 실패하면 ERROR(FETCH, `list:{지역}:{유형}`)를 남기고 다음 조합으로 가며(그 조합의 앞 쪽에서 받은 공고는 처리한다), 모든 조합이 실패하면 실행을 FAILED로 끝낸다. 100쪽(1만 건)을 넘으면 나머지를 받지 않고 WARNING(FETCH, LIST_PAGE_LIMIT)을 남긴다. 게시일 범위의 기본값은 1년 전 달 초 ~ 오늘(한국 날짜)이다 — 예비입주자 모집 등은 게시 뒤 몇 달씩 접수한다.
    - **조회 지역**: 처음 받는 공고는 이번 목록에서 먼저 나온 지역(서울 → 인천 → 경기), 이미 받은 공고는 처음 받은 지역(원천 응답의 queryRegion)으로 받는다 — 목록 조합 하나가 실패해도 공고 단위 칸의 지역과 이름 별칭 키(규칙 8)가 바뀌지 않게(규칙 15).
    - **목록 행으로 거르기**: 수집 범위 밖(규칙 14 제외)은 상세를 부르지 않고 센다(그 공고의 지난 실패 기록은 닫는다). 분류표에 없는 조합과 모르는 연계시스템(02·03 밖)은 WARNING(NORMALIZE, UNCLASSIFIED_TYPE)으로 남긴다.
    - **다시 받을 공고**: 다음 중 하나만 상세·공급정보를 부른다. ① 처음 보는 공고, ② 목록 행이 지난번과 다른 공고(공고명·상태·게시일·공고 시작일·마감일·상세 화면 링크·공급정보 유형·공급 유형 — 순번·전체 건수는 조회마다 달라 빼고 본다), ③ 접수가 끝나지 않았고(상태 ≠ 접수마감) 받은 지 12시간이 지난 공고(일정·세대가 목록 행 변화 없이 바뀔 수 있다 — 낮에 수동으로 돌렸거나 예약 실행이 늦어져도 다음 날 예약 수집이 건너뛰지 않게 12시간), ④ 미해결 ERROR가 있는 공고(저장에 실패한 기존 공고는 목록 행이 그대로라 이것이 없으면 다시 받지 않는다). `--full`이면 모두 부른다. 받았지만 수집 지역 안에 남는 칸이 없어 저장하지 않은 공고는 WARNING(NORMALIZE, NO_LISTING_IN_REGION)에 목록 행을 남겨 저장한 공고처럼 ②·③으로 판단한다.
    - **처리**: 공고 4건을 동시에 처리한다. LH API 호출이 네트워크 오류나 502·503·504로 끝나면 같은 실행에서 2번까지(2초·4초 쉬고) 다시 부른다 — 수동 실행(미국의 GitHub 실행기)에서 부르면 네트워크 오류가 간헐적으로 난다. 10초 이상 걸린 뒤 실패한 시도(시간 초과 60초, 게이트웨이의 504 SERVICETIMEOUT, 오래 기다리다 닫힌 연결 등)는 원천이 멈춘 것으로 보고 다시 부르지 않고, 상세·공급정보 중 하나가 실패하면 남은 쪽은 취소한다. 그래도 실패하면 ERROR(FETCH — 메시지에 목록·상세·공급정보 중 어느 API인지, 시도마다 걸린 시간(초, 내림 — 예: 0·15초)과 시도 횟수, 네트워크 오류면 원인 코드(ECONNRESET 등)와 끊긴 단계(응답 전·본문 중)를 적는다. 주소에 인증키가 있어 오류 원문은 적지 않는다), 믿을 수 없는 응답은 규칙 13대로 ERROR(FETCH), 정규화 중 예상 못 한 오류는 ERROR(NORMALIZE, NORMALIZE_FAILED), 저장 실패는 한 번 더 시도한 뒤 ERROR(SAVE, WRITE_FAILED)로 남기고 다음 공고로 간다. 정규화·저장 경고는 합쳐(같은 단계·코드는 한 줄) WARNING으로 남긴다. 기록조차 못 하는 오류(DB 끊김 등)가 나면 다른 일꾼은 하던 공고까지만 마치고 멈춘 뒤 실행을 FAILED로 닫는다.
    - **시간 한도**: 시작한 뒤 한도가 지나면 새 공고·단지를 시작하지 않고 끝낸다 — 명령 실행은 2시간, 매일 예약 실행은 3분이다. 예약 실행은 Vercel 함수가 300초에 끊기는데 시간 한도는 새 공고를 시작하지 않을 뿐이고(목록 단계는 보지 않고, LH 요청 하나는 재시도까지 1분 반 가까이 걸린다), 그래서 시작 4분에 원천 요청 마감을 두어 하던 요청까지 끊고(실패 원인 CronDeadline) 실행을 닫는다. 남은 공고는 다음 실행이 ①·④로 이어 받는다(sync_runs.error_message에 넘긴 건수).
    - **결과**: 실패가 없으면 SUCCEEDED. 실패가 목록 조합뿐이거나 저장·건너뜀이 하나라도 있으면 PARTIAL. 받으려던 공고가 모두 실패하면 FAILED.
    - **단지 사진**(LH만): 공고 처리 뒤, 좌표 앞에 보기 페이지 주소인 단지 사진을 실제 사진 주소로 바꾼다(규칙 16). 실행 요약에 바꾼 단지 수를 적는다.
    - **단지 좌표**: 공고 처리 뒤(어느 원천의 실행이든) 주소가 있고 geocode_status가 NULL이며 칸이 있는 단지를 오래된 순으로 실행당 2,000곳까지 카카오 로컬 주소 검색(REST 키는 비밀값으로만 둔다 — 로컬은 .env, 예약 수집은 Vercel 환경 변수, 수동 실행은 GitHub Secrets. 예약 경로에 키가 없으면 경고 로그를 남기고 좌표만 건너뛴다)으로 찾는다. 판별 키(정리한 주소)로 먼저, 못 찾으면 주소 원문으로 찾는다. 지번·도로명 주소로 맞은 결과(REGION_ADDR·ROAD_ADDR)만 OK로 쓰고, 지명·도로명만 맞은 결과(그 지역의 중심 좌표)나 결과가 없으면 NOT_FOUND로 판정해 다시 부르지 않는다. 서비스 오류는 WARNING(GEOCODE)을 남기고 NULL로 둬 다음 실행이 다시 시도한다. 인증 오류(401·403)·호출 한도 초과(429, 또는 카카오의 HTTP 400 + code -10)·연속 5회 실패면 남은 단지를 부르지 않고 멈춘다. 관리자가 고친 좌표(MANUAL)와 이미 판정한 단지는 건드리지 않는다. 단지 좌표는 원천과 상관없는 값이라, 좌표를 얻거나 NOT_FOUND로 판정하면 어느 원천의 실행이 남긴 좌표 경고든 닫는다.
    - **첫 실제 수집**(2026-11-10, 개발 DB, 게시일 2025-11-01~2026-11-10): 목록 527건 → 수집 범위 밖 14건(목록 단계 13·남는 칸 없음 1), 상세·공급정보 호출 공고 476건(같은 날 먼저 받은 38건 건너뜀), 새 공고 380·갱신 12·정정 묶음 참조 79, 실패 4 — [전국] 일반 매입임대 3건은 공급정보 API만 SS_CODE N(상세는 정상, LH 쪽 문제로 다음 실행이 다시 시도), [재게시] 공공분양 1건은 상세에 일정 목록 없음(DETAIL_EMPTY). 경고는 접수 날짜·시각 불일치 12, 정정 판별(SAME_TITLE_NOT_CORRECTION 9·CORRECTION_AMBIGUOUS 7 — 미결 7), 단지 판별(UNIT_COMPLEX_UNMATCHED 9 등), 날짜 자리 표시값(9999.12.31·2999.01) 16. 걸린 시간 4분 35초. 좌표는 100곳(OK 85·NOT_FOUND 15)을 찾은 뒤 카카오 호출 한도에 걸렸다(미결 8).
    - **청약홈이 다른 점**: 목록은 다섯 갈래(APT·무순위·임의공급·오피스텔/도시형·공공지원 민간임대)를 모집공고일 범위로 쪽(500건)마다 받고(갈래 하나가 실패하면 ERROR(FETCH, `list:{갈래}`)), 상세가 곧 목록이라 기관·지역·분류(규칙 18)를 목록 단계에서 가린다 — 민간 분양이 대부분이라(1년에 1,100여 건) 주택형·경쟁률을 부르지 않고, 지난 실패 기록은 한 번에 닫는다. 다시 받을 공고는 ① 처음 보는 공고 ② 상세 행이 바뀐 공고(행 전체 비교) ③ 진행 중(접수·당첨자 발표·계약 날짜 중 가장 늦은 날이 오늘 이후 — 일반공급 경쟁률은 접수가 끝나야 생긴다)이고 받은 지 12시간이 지난 공고, 끝났지만 끝나기 전에 받은 공고(한 번 더 — 수집이 며칠 멈춘 사이 끝났으면 마지막 경쟁률·일정을 잃지 않게) ④ 미해결 ERROR가 있는 공고다. 경쟁률 API는 요청이 겹치면 429(요청 과다)를 주므로 공고마다 주택형·경쟁률(APT는 특별공급 신청현황까지)을 차례로 부르고 공고 2건씩 처리하며(동시 요청 2건 이하) 429는 1·2·4초(원천이 Retry-After를 주면 그만큼, 30초가 넘으면 기다리지 않고 실패로 남겨 다음 실행에 맡김) 쉬었다가 3번까지 다시 부른다. 네트워크 오류는 다시 부르지 않고 원인 코드(ECONNRESET 등)를 적어 다음 실행에 맡긴다. 저장할 원천 응답은 상세·주택형·경쟁률·특별공급 신청현황 묶음이다.
    - **청약홈 첫 실제 수집**(2026-11-11, 개발 DB, 모집공고일 2025-11-01~2026-11-11, LH 수집 직후): 목록 1,231건 → 수집 범위 밖 1,165건(민간 사업·수도권 밖), 공공 4기관 66건. 처음에는 공고 4건씩 처리해 13건이 429로 실패했고(그래서 2건씩·재시도를 넣었다), 다음 실행이 그 13건만 다시 받아 LH 공고에 이어짐 36건·새 공고 30건(LH API에 없는 LH 공고 10, GH·SH·iH 20)·신청 인원이 있는 칸 27개·미해결 ERROR 0이 됐다. 모두 다시 받기(--full)로 66건을 다시 받아도 실패 0건(6초).
18. **청약홈 수집 분류·정규화**(`src/modules/subscription/sync/applyhome/`). 청약홈은 공고를 APT·무순위(잔여세대·불법행위 재공급)·임의공급·오피스텔/도시형/민간임대·공공지원 민간임대 다섯 갈래로 주고, 갈래마다 상세(목록을 겸함)·주택형·경쟁률 조회가 있다. 모집공고일은 임의공급·공공지원 민간임대만 YYYYMMDD, 나머지는 YYYY-MM-DD로 적는다.
    - **공급기관**: 사업주체(BSNS_MBY_NM)를 쉼표·'/'·'·'로 나눠, 항목 하나라도 기관 이름으로 시작하고 그 뒤에 조직 이름(경기남부지역본부·세종특별본부 등 '…본부')만 붙으면 그 기관이다 — 한국토지주택공사 → LH, 서울주택도시개발공사·서울주택도시공사·SH공사 → SH, 경기주택도시공사·경기도시공사 → GH, 인천도시공사 → IH. 민간 건설사와의 공동 사업('인천도시공사,(주)대우건설,…')도 그 기관 공고이고, 두 기관의 공동 사업은 먼저 적힌 기관(대표 사업주체)으로 둔다. '…경기도시공사참여가로주택정비사업조합'처럼 기관 이름 뒤에 다른 말이 붙은 조합과 다른 지방 공사(부산도시공사 등)·민간 사업은 수집하지 않는다. 기관 사업의 민영 주택 공고('고덕 자연앤 하우스디(A4BL)(민영)')도 수집한다(사용자 결정 2026-11-10).
    - **판정 순서**: 공급기관 → 지역 → 분류 → 응답 검사. 청약홈 목록은 전국 단위라, 지방 공고가 분류표 밖 경고나 빈 응답 오류로 쌓이지 않게 기관·지역을 먼저 본다. 셋 다 상세 행만으로 정해져 수집기가 주택형·경쟁률을 부르기 전에 거를 수 있다.
    - **분류**(`갈래-구분 코드` → supply_category): APT는 분양구분(RENT_SECD) 0 분양주택 → SALE, 1 분양전환 가능 임대(6년·10년 공공임대) → PUBLIC_RENTAL(LH 06-52·06-08과 같은 분류). 무순위(HOUSE_SECD 04)·불법행위 재공급(06)·임의공급(11) → SALE. 도시형생활주택·오피스텔(HOUSE_DTL_SECD 01·02) → SALE. 표에 없는 조합(민간임대·생활숙박시설·공공지원 민간임대)은 저장하지 않고 WARNING(NORMALIZE, UNCLASSIFIED_TYPE)으로 남긴다.
    - **지역**: 공급 위치(HSSPLY_ADRES)의 시도, 읽지 못하면 공급지역명(SUBSCRPT_AREA_CODE_NM). 서울·인천·경기 밖이면 저장하지 않는다.
    - **공고·칸**: 원천 키 `{HOUSE_MANAGE_NO}:{PBLANC_NO}`, 공고명 HOUSE_NM, 게시일 RCRIT_PBLANC_DE, 신청 링크 PBLANC_URL(없으면 HMPG_ADRES), 공급 유형은 구분 이름을 이어 적는다('APT·국민·분양주택', '무순위'). 청약홈은 정정을 같은 공고번호에 덮어써 공고명에 정정 표시가 없다(정정 단계 0). 공고 하나가 단지 하나라 칸도 하나다 — 단지 이름은 공고명 끝의 '(본청약)'·'(후속사업)'·'(국민)'·'(민영)'·'(민영주택)'·'(n차)'를 뗀 이름(같은 사업의 n차 무순위·국민/민영 공고가 한 단지로 모이게), 주소는 공급 위치, 판별 키는 규칙 8(블록 주소는 키가 없어 이름 별칭으로 찾는다). 같은 지번을 공급 위치로 쓰는 다른 블록(안양 에버포레 A1BL·A2BL '관양동 521번지 일원')은 규칙 8대로 한 단지가 된다 — 평면도를 붙일 때 관리자가 나눈다. 입주 예정월 MVN_PREARNGE_YM.
    - **주택형**: 주택형 행(Mdl)마다 하나. 표기는 HOUSE_TY의 앞 0을 뗀 값(타입은 'A'·'A1'처럼 영문자로 시작), 전용면적은 그 숫자(오피스텔은 TP·EXCLUSE_AR), 이번 공급 세대는 일반공급(SUPLY_HSHLDCO) + 특별공급(SPSPLY_HSHLDCO), 금액은 최고 금액 열(만원, 쉼표가 붙기도 함) × 10,000 — 분양주택은 분양가(sale_price_won), **분양전환 가능 임대는 임대보증금**(deposit_won. 같은 공고 LH 공급정보 LS_GMY를 만원 단위로 내린 값이다 — 군포대야미 A-1 55A 8,561만원 ↔ 85,614,000원). 숫자가 아니거나 원으로 바꿔 BIGINT를 넘으면 금액을 비우고 price_note에 원문을 둔다. 칸의 공급 세대는 주택형 합이다(공급규모 TOT_SUPLY_HSHLDCO는 단지 전체 세대라 쓰지 않는다).
    - **믿을 수 없는 응답**: 상세에 주택관리번호·공고번호·주택명이 없거나, 주택형 응답이 비거나, 주택형 행에 다른 공고(주택관리번호·공고번호가 다름)가 섞이면 저장하지 않고 ERROR(FETCH, DETAIL_EMPTY·MODELS_EMPTY·MODELS_MISMATCH)로 남긴다(규칙 13 — 빈 응답으로 기존 주택형을 지우거나 남의 주택형을 저장하지 않게). API 클라이언트는 HTTP 200이어도 목록(data)이 없는 응답(오류 본문의 code를 ODCLOUD_{code}로)과 주택형·경쟁률이 20쪽(1만 행)을 넘는 응답을 오류로 올리고, 공고 키가 없으면 조건 없이 전체를 묻지 않게 부르지 않는다.
    - **신청 인원**: 경쟁률은 주택형·순위·거주지역별로 오며, 청약홈으로 접수받은 공고(LH 민간참여형·GH 민영·iH 공동 사업·무순위·임의공급·오피스텔)에만 있다 — LH 공공분양은 마감된 공고도 0건이다(기관이 직접 접수). 주택형의 신청 인원 = 일반공급 신청(REQ_CNT, 모든 순위·거주지역 합) + 특별공급 신청(APT만, 특별공급 신청현황의 지역 × 유형별 신청 수와 기관추천 확정·이전기관 — 기관추천 예비는 뺀다). 공급 세대(일반 + 특별공급)와 같은 범위를 세어야 경쟁률이 맞는다. 셀 수 없으면 신청 인원을 정하지 않아(저장 단계가 알던 값을 그대로 둔다) 경쟁률 응답이 잠시 비어도 값을 지우지 않는다 — 경쟁률이 없는 공고(기관이 직접 접수·접수 전)가 그렇고, 특별공급 세대가 있는데 신청현황이 없는 주택형은 일반공급만 세면 낮게 나와 정하지 않으며 WARNING(MATCH, SPECIAL_APPLICATIONS_MISSING). 특별공급만 있는 주택형(일반공급 0세대)은 일반공급 경쟁률 행이 없어도 일반공급 0명으로 센다, 주택형 목록에 없는 경쟁률 주택형은 WARNING(MATCH, COMPETITION_TYPE_UNMATCHED), 다른 공고의 경쟁률·신청현황이 섞이면 저장하지 않고 ERROR(FETCH, COMPETITIONS_MISMATCH). 칸의 신청 인원은 주택형이 모두 알 때만 그 합이다. 접수 중인 공고는 경쟁률이 나중에 생겨, 접수가 끝나지 않은 공고를 다시 받을 때 채워진다(규칙 17과 같은 방식).
    - **LH 공고 잇기**: 규칙 19.
19. **원천이 다른 같은 공고 잇기**(`notice-writer.ts`·`site-keys.ts`). LH와 청약홈은 같은 공고를 이름을 달리해 올리고('시흥거모 S-1블록 공공분양주택 입주자모집공고' ↔ '시흥거모지구 S-1블록 공공분양(본청약)') 공통 키가 없다. 원천 키(규칙 7 앞부분)와 정정 묶음(규칙 7)으로 찾지 못하고 정정 묶음 후보도 없는 공고는 다른 원천의 같은 공고를 찾는다.
    - **후보**: 기관·게시일·분류(supply_category)가 같고 다른 원천이 붙은 수집 공고(origin = SYNC). 같은 원천끼리는 잇지 않는다(그것은 정정 묶음의 일이다).
    - **같은 공고**: 신혼희망타운 여부(공고명의 '신혼희망')가 같고, 어느 한쪽 공고명에서 뽑은 '지구|블록' 열쇠가 다른 쪽의 공고명·단지 이름·주소 열쇠와 겹친다 — 단지 주소끼리만 겹치는 것은 여러 블록을 모은 예비입주자 공고가 우연히 겹칠 수 있어 보지 않는다. 블록 앞 낱말 중 지구가 아닌 말(단지 번호 '4단지', 공급 유형 '영구임대'·'국민임대', 사업 이름 '도시개발사업', '공동', 여러 곳에 있는 '테크노밸리'·'신혼희망타운' — '…단지·…임대·…주택·…사업'으로 끝나는 말)은 열쇠로 쓰지 않는다(개발 DB의 LH 단지에서 '단지|A3'를 두 공고가 나눠 갖는 것을 확인). 지구는 블록 앞의 한 낱말(주소 앞의 동 이름과 섞이지 않게)에서 붙여 쓴 '지구'·'공공주택지구'·'내'를 뗀 이름이고, 블록은 앞 0과 '-'를 뗀다('고양창릉 공공주택지구 내 S-01블록' → '고양창릉\|S1'). 블록만으로는 다른 지구가 함께 걸리고(안산신길2 A-6·시흥거모 A-6), 같은 날·같은 블록에 공공분양과 신혼희망타운(과천주암 C1)·6년 공공임대(구리갈매 A-4)가 따로 올라와 분류·신혼희망 여부도 본다. 공고명에 블록이 없으면(창릉 우미 린) 주소의 블록으로 맞춘다.
    - **결과**: 같은 공고가 하나이고 이 원천이 이미 이어진 같은 현장 공고가 없으면 그 공고에 원천 참조를 더한다. 어느 원천이 값을 정할지는 규칙 12대로다 — 청약홈이 나중에 오면 참조만 더하고, 청약홈으로 먼저 만든 공고에 LH가 오면 LH가 우선 원천이 되어 공고 값·칸을 다시 쓴다(칸은 LH의 단지로 바뀐다). 둘 이상이면 어느 공고인지 몰라 새 공고로 두고 WARNING(MATCH, CROSS_SOURCE_AMBIGUOUS). 이 원천의 다른 공고가 이미 이어진 같은 현장 공고가 있으면 받는 순서에 따라 엉뚱한 쪽이 차지하지 않게 잇지 않고 WARNING(MATCH, CROSS_SOURCE_TAKEN). 없으면 새 공고다(LH API에 없는 LH 민간참여형·GH·SH·iH 공고). LH가 넘겨받은 공고의 청약홈 단지는 칸 없이 남는다 — 지도에 나오지 않아 지오코딩하지 않지만(규칙 17), 청약홈 별칭이 그 단지를 가리켜 같은 현장의 다음 청약홈 공고(무순위 등)는 그 단지에 붙는다. 수집 순서상 LH가 먼저 받아 드물고, 생기면 관리자가 별칭을 옮긴다.
    - **실데이터 확인**(2026-11-10): 개발 DB의 LH 원천(509건)을 테스트 DB에 다시 저장한 뒤 청약홈 1년치를 이어 저장하면, 청약홈 공공 4기관 공고 66건 중 36건이 LH 공고에 참조로 이어지고(손으로 대조한 짝과 같다) 후보가 여럿이거나 이미 이어진 공고와 겹치는 경고는 없으며, 나머지 30건은 LH API에 없는 LH 공고 10건과 GH·SH·iH 공고 20건이다. 신청 인원은 25칸에 채워진다.
20. **이메일·비밀번호**(S1): 이메일은 앞뒤 공백을 버리고 소문자로 바꿔 저장·비교한다. 이미 쓰는 이메일이면 가입을 ERR-004로 막는다. 비밀번호는 8자 이상이고 영문·숫자·특수문자를 모두 담아야 한다(REQ-GU-007, web 가입 안내). 64자 상한은 이 문서가 더했다(아주 긴 입력으로 해시 계산을 오래 붙잡지 못하게). 특수문자는 영문 자판의 기호다. 이름은 앞뒤 공백을 버리고 1~50자, 휴대폰은 하이픈·공백을 뺀 숫자가 010·011·016~019로 시작하는 10~11자리여야 한다. 어기면 ERR-005. argon2id로 해시하고 원문은 어디에도 남기지 않는다.
21. **개인정보 암호화**(S1): 이름·휴대폰 번호는 AES-256-GCM으로 암호화하고 암호문 앞에 키 버전을 붙인다(키를 바꿔도 옛 행을 읽게). 휴대폰은 숫자만 남긴 뒤 암호화하고, 같은 번호 찾기용 phone_hash는 다른 키의 HMAC-SHA256이다. 키는 저장소 밖 환경 변수에 둔다. 원문은 본인 응답(API-002·008·090)에만 싣고 로그·감사 로그에는 넣지 않는다.
22. **로그인과 잠금**(S1): 없는 이메일·비밀번호 없는 회원(카카오 전용)·틀린 비밀번호는 모두 같은 ERR-002로 답한다(가입 여부를 드러내지 않는다). 없는 이메일에도 미리 만든 가짜 해시로 같은 검사를 한 번 해서 응답 시간으로 가입 여부를 알 수 없게 한다. 비밀번호를 검사하기 **전에** 시도 한 번을 한 UPDATE로 잡는다 — 잠기지 않은(locked_until이 없거나 지난) 회원만 잡히고 failed_login_count를 올리며, 다섯 번째를 잡을 때 locked_until = 지금 + 30분으로 잠근다(잠금이 지난 뒤 첫 시도는 1부터 센다). 잡지 못하면(잠김) 비밀번호가 맞아도 ERR-012로 막는다. 읽고 나서 검사하면 동시에 보낸 요청이 모두 잠금 검사를 지나 몇 번이든 맞혀 볼 수 있어서다 — 이렇게 하면 동시에 보내도 30분에 다섯 번까지만 검사한다. 비밀번호가 맞으면 횟수를 0으로, 잠금을 풀고(다섯 번째 시도가 맞은 경우), last_login_at을 지금으로 바꾼다. 비밀번호를 재설정하면 잠금도 푼다. 성공·실패·잠금은 audit_logs에 남긴다.
23. **토큰**(S1): access는 HS256 JWT(15분, 회원 id·역할·로그인 묶음 id(family_id))이고 서버에 저장하지 않는다. refresh는 32바이트 난수이고 DB에는 SHA-256만 둔다. 로그인하면 새 family로 발급한다. 재발급(API-005)은 토큰에 used_at을 찍고 같은 family로 새 refresh와 access를 준다. used_at이 찍힌 지 30초가 안 된 토큰이 다시 오면 여러 탭·동시 요청으로 보고 같은 family로 새 토큰을 준다 — 30초 안에는 몇 번이든(web 서버가 동시 재발급을 하나로 묶을 수 없다). family에 폐기된 토큰이 하나라도 있으면 그 family의 토큰은 모두 쓸 수 없다 — 폐기와 재발급이 엇갈려 폐기 UPDATE가 보지 못한 새 토큰이 생겨도 다음 재발급에서 막힌다. 그보다 늦게 다시 오거나 revoked_at이 있는 토큰이 오면 그 family를 모두 폐기하고 ERR-006으로 답하며 TOKEN_REUSE를 남긴다. 만료된 토큰도 ERR-006. 로그아웃(API-004)은 본문 없이 access의 로그인 묶음 id로 그 family를 폐기한다 — 이미 낸 access는 만료(15분)까지 남는다. 만료·폐기 뒤 30일이 지난 행은 정리 배치가 지운다.
24. **카카오 로그인**(S1): web이 받은 인가 코드와 redirectUri로 API가 카카오 토큰을 받고 사용자 정보(회원번호·닉네임·프로필 사진·이메일과 그 인증 여부)를 읽는다. social_accounts에 (kakao, 회원번호)가 있으면 그 회원으로 로그인한다(규칙 23, 잠금은 이메일 로그인에만). 없으면 계정을 만들지 않고 `isNew: true`와 가입 토큰(HS256 JWT 10분, 카카오 회원번호·닉네임·사진·이메일·인증 여부)을 준다. 가입 완료는 가입 토큰과 약관 동의(규칙 26)를 받아 users·social_accounts·user_roles(CITIZEN)·user_agreements(KAKAO_SIGNUP)를 한 트랜잭션으로 만들고 토큰을 준다. 이미 이어진 카카오 회원번호면 새로 만들지 않고 그 회원으로 로그인한다(두 번 누름). 동시에 두 번 와서 한쪽이 UNIQUE(이메일이나 제공자·회원번호)에 걸리면 (kakao, 회원번호)를 다시 찾아 있으면 그 회원으로 로그인한다. 카카오 이메일이 인증된 이메일이고 쓰는 회원이 없으면 users.email에 넣고, 다른 회원이 쓰면 ERR-004로 막는다(§2.2 S1-9). 인증되지 않은 이메일은 social_accounts.email에만 둔다.
25. **비밀번호 재설정**(S1): 요청은 이메일을 받아 비밀번호가 있는 회원이면 32바이트 토큰(DB에는 SHA-256)으로 30분짜리 링크를 메일로 보낸다(지금은 개발용 발송, §2.2 S1-1). 회원이 없거나 카카오 전용이어도 같은 성공 응답을 준다. 같은 회원에게 1분 안에 다시 요청하거나 1시간에 5번을 보냈으면 같은 성공 응답만 주고 보내지 않는다 — 횟수 초과만 ERR-012를 주면 비밀번호가 있는 회원인지가 드러난다. 같은 회원의 요청은 트랜잭션 잠금(pg_advisory_xact_lock)으로 차례로 세어, 동시에 여러 번 와도 횟수를 넘겨 링크를 만들지 않는다. 메일 발송이 실패해도 같은 성공 응답을 주고 로그에는 제목만 남긴다. 확정은 토큰과 새 비밀번호(규칙 20)를 받아 토큰에 used_at을 찍고, 그 회원의 쓰지 않은 다른 재설정 토큰에도 used_at을 찍어 못 쓰게 하고, refresh 토큰을 모두 폐기(revoked_at)하고 잠금을 푼다 — 이미 발급한 access 토큰은 만료(15분)까지 남는다. 없거나 쓴·만료된 토큰은 ERR-005. 요청은 `POST /api/auth/password/reset-request`(정의서 미등록), 링크는 `{WEB_BASE_URL}/password/reset?token=…`(web 재설정 화면 AUTH-04 — WEB_BASE_URL은 http(s)만 받고, 하위 경로가 있으면 그 아래로 잇는다). 토큰이 주소의 쿼리에 실려 web 서버 요청 기록·Referer·브라우저 기록에 남을 수 있어, S1-e에서 재설정 화면에 `Referrer-Policy: no-referrer`를 두고 토큰을 읽은 뒤 주소에서 지운다(history.replaceState). 받는 사람·본문을 서버 로그에 남기는 개발용 발송은 Vercel 밖(`VERCEL_ENV` 없음)에서 `NODE_ENV`가 production이 아닐 때만 쓴다. Vercel 배포(운영·미리보기 — 실행기에 따라 운영에서도 NODE_ENV가 development일 수 있다)와 `NODE_ENV=production`은 업체를 붙이기 전까지 보내지 않고 제목만 경고로 남긴다 — 판별이 어긋나면 링크를 남기지 않는 쪽으로 닫힌다. 요청 응답 시간은 회원이면 DB 왕복이 더 있어 통계로 가입 여부를 짐작할 수 있다 — 업체를 붙일 때(S1-e 전) 응답 뒤 처리나 고정 응답 시간으로 맞춘다. 인증 없는 요청이라 IP별 제한은 미결 20. 횟수 제한은 회원마다 보낸 링크(password_reset_tokens.created_at)로 센다.
26. **약관 동의와 append-only**(S1): 가입(이메일·카카오)은 필수 3종(AGE14·TERMS·PRIVACY)이 모두 true여야 한다 — 아니면 ERR-005. 마케팅은 받은 값 그대로 남긴다. 동의는 종류마다 effective_at ≤ 오늘(한국 날짜)인 버전 가운데 effective_at이 가장 늦은 버전에 남긴다(종류마다 하루에 하나라 하나로 정해진다). user_agreements·audit_logs는 UPDATE·DELETE를 막는 트리거(`reject_append_only_change`, 오류 코드 P0001)를 둔다(초안 §6 규칙 6). 행 트리거라 TRUNCATE는 막지 않는다 — 테스트 정리와 관리 작업만 쓴다. 보존 기간이 지난 행은 미결 17이 정해진 뒤 테이블 소유자가 관리 작업에서 지운다(트리거를 잠시 끄거나 audit_logs 월 파티션을 떼어 낸다). 초안 §6 규칙 6의 '앱 DB 계정의 UPDATE·DELETE 권한 회수'는 지금 앱과 마이그레이션이 같은 DB 계정(테이블 소유자)을 써서 미룬다 — 배포 때 앱 전용 계정을 나누면 함께 한다(미결 17).
27. **프로필**(S1, API-090·091): 조회는 본인의 이름·이메일·휴대폰(복호화한 원문)·인증 여부(phone_verified_at)·닉네임·자기소개·관심 분야·사진 주소를 준다. 수정은 web 프로필 수정 화면의 칸 전부(닉네임·휴대폰·자기소개·관심 분야)를 받는다 — 이름·이메일은 바꾸지 않는다. 닉네임은 앞뒤 공백을 버리고 1~20자, 자기소개는 300자까지이고 빈 값이면 비운다, 관심 분야는 web 선택지(인테리어·청약·가구·리뷰·Q&A) 가운데 겹치지 않게, 휴대폰은 규칙 20과 같은 형식이고 빈 칸이나 null이면 지금 번호를 둔다(번호가 없는 회원은 조회가 null을 준다), 자기소개 null은 빈 값과 같다. 번호가 바뀌면(HMAC이 다르면) 암호문·HMAC을 바꾸고 phone_verified_at을 비운다 — 인증은 번호에 붙는다. 바뀐 항목이 없으면 저장하지 않고, 바뀌면 PROFILE_UPDATED에 바뀐 항목 이름만 남긴다. 알림 설정(`notifications`)은 S2에서(초안 D7).

---

## 6. 개발용 시드

| 항목 | 내용 |
|------|------|
| 파일 | `/src/database/seed-data/complexes.json`(v0.2의 subscriptions.json을 바꿈), `/src/database/seed.ts` |
| 출처 | zipboda-web `src/shared/api/housing-data`(catalog·geocode) + 3D 검수 목록(`src/entities/floorplan/api/models/reviewed.json`), 2026-10-22 기준. 모두 LH 현황도에서 추출한 실데이터다 |
| 내용 | **단지 9개(서울 LH 매입임대 건물, 주소·좌표 포함)와 호별 평면도 66건(3D 20건), 단지마다 LH 원천 이름 별칭(method = MANUAL)** 만 둔다. v0.2 시드의 공고 정보(일정·경쟁률 등)는 web 화면용으로 맞춘 값이라 지운다(backend.rule A1) |
| 실제 공고와 연결 | LH '26년 3차 청년 매입임대주택 예비입주자 모집공고'(PAN_ID 2015122300020759)의 건물 행은 주소·시군구 없이 이름과 시도만 온다. 그래서 시드의 MANUAL 별칭(규칙 8 ②)을 **시군구 없이**(빈 문자열) 걸어 9개 단지에 잇고, 평면도는 단지에 붙어 있어 함께 노출된다. 9곳 이름 모두 그 공고의 건물 이름과 완전히 같다(2026-11-06 확인). 다른 유형(든든전세 등)은 같은 건물 이름에 시군구를 붙여 주므로, 그 공고로 이을 때는 시군구가 있는 별칭을 따로 더한다 |
| 실행 | `pnpm db:seed` — 여러 번 실행해도 결과가 같다. 운영(`NODE_ENV=production`)이거나 DB 주소가 로컬(localhost·127.0.0.1)이 아니면 실행되지 않는다(원격에 일부러 넣을 때만 `SEED_ALLOW_REMOTE_DATABASE=true`) |
| 제거 시점 | 평면도를 관리자 화면에서 올릴 수 있게 되면(S4 API-122) 시드 대신 그 경로로 옮기고 지운다. 그 전에 운영에 평면도가 필요하면 미결 12 |

---

## 7. 미결 사항

| # | 항목 | 내용 | 결정 시점 |
|---|------|------|-----------|
| 1 | ~~공고 식별자 체계~~ **해결(v0.3)** | 내부 id + 원천 참조(notice_sources: LH `{연계시스템}:{PAN_ID}`, 청약홈 `{주택관리번호}:{공고번호}`). 공고 하나가 원천 참조 여러 개를 가진다(정정본 포함) | — |
| 2 | ~~공급 주택형 원천~~ **해결(v0.3)** | LH 공급정보 API·청약홈 주택형(Mdl) → subscription_units(원문 표기·면적·구간·호수·세대·금액·가격 안내) | — |
| 3 | 3D 자산 형식 | 정의서(API-032)는 glTF/GLB URL, web은 평면도 JSON으로 3D를 생성한다. floorplan_assets 설계 전 결정 필요. 초안 D9는 평면도 모델 JSON을 DB(jsonb, floorplan_models)에 두고 파일은 미디어로 관리하기를 권장한다 | S4 착수 전 |
| 4 | ~~정의서에 없는 응답 필드~~ **해결(v0.3.17)** | web 기준으로 API 응답에 먼저 넣은 필드(recruitCount·contractDate·noticeTitle·null을 허용한 `units[].size` 등)와 필터 선택지 API를 API 정의서 v0.6(2026-11-25)에 옮겼다 — API-010·011·012·031·095 갱신, API-017 신규, ITF-014~017 신규. 앞으로 생기는 차이는 /docs/ZIPBODA_api-contract-delta.md에 모은다 | — |
| 5 | ~~목록 정렬을 SQL로~~ **해결(v0.2.3)** | 목록은 조건·정렬(D-day·경쟁률은 SQL 식으로 계산)·LIMIT/OFFSET·건수까지 DB가 하고, id 동순위는 `COLLATE "C"`(문자 코드 순)로 가른다. 측정(2026-10-23, 로컬, /test/perf, 동시 10, 필터 없는 목록 P95): 1만 건 540~578ms → **39~43ms**, 5만 건 177~211ms. **v0.3 재측정(2026-11-02, PR 1)**: 합성 데이터를 공고×단지 구조로 바꿔(공고당 칸 2, 칸당 주택형 2, 공고 단위 칸 5%, 이름 연결 70%, 단지 20%에 평면도) 같은 도구·조건(동시 10, 측정 DB만 병렬 쿼리 끔)으로 잼 — 목록 시나리오 8종 P95 1만 칸 58~133ms, 5만 칸 39~222ms(가장 느린 것은 검색어·지역+기관+면적). 필터 선택지는 처음 모양에서 5만 칸 P95 506ms였다 — 면적 구간 확인을 EXISTS로 감싸면 플래너가 주택형 전체로 해시를 만든 뒤에야 첫 행을 봐서, 맞는 행에서 바로 멈추는 모양으로 따로 두고 선택지 16개를 한 쿼리로 물어 **31ms**(1만 칸 32ms) | — |
| 6 | 지도 핀 개수 | API-012는 영역 안의 핀을 모두 준다. 합성 공고로 서울 영역 핀 4,049개(1만 건)에서 P95 426ms, 19,877개(5만 건)에서 1.8초 — 응답 크기가 핀 수에 비례한다. 확대 단계별 상한이나 서버 클러스터링(격자로 묶은 개수)을 둘지 web 지도와 함께 정한다. v0.3에서는 같은 단지가 여러 공고에 나와 핀이 겹치므로 핀을 단지 단위로 묶을지, 좌표 인덱스를 GiST로 바꿀지도 함께 정한다. v0.3 합성 데이터(좌표 있는 단지 30%)에서 서울 영역 핀 1,238개(1만 칸) P95 170ms, 6,027개(5만 칸) P95 556ms(2026-11-02). 참고: Docker로 띄운 Postgres는 /dev/shm 기본 64MB라 shm_size를 넉넉히 준다. **실데이터(2026-11-11)**: 좌표 있는 칸 1,324개(전체 3,276칸) — web 지도 옆 목록이 핀마다 카드를 그려 핀을 목록 한 칸 모양으로 바꿨고, web은 영역 없이 전체 핀을 한 번 받는다(응답 771KB·0.2~0.6초, API 압축 없음). 핀이 늘면 영역별 조회·단지 단위 핀으로 옮긴다. 핀 id를 다시 읽을 때 칸마다 bind 파라미터를 하나씩 써서 핀이 6.5만 개를 넘으면 PostgreSQL 파라미터 상한(65,535)에 걸리던 것은 v0.3.15에서 배열 파라미터(`= ANY`) 하나로 바꿨다(Prisma `in`은 id 7만 개도 통과 확인). 배포할 때 응답 압축(리버스 프록시나 압축 미들웨어)을 켠다. **결정(v0.3.15, 2026-11-19)**: 좌표 있는 칸 1,087개 응답 658KB·gzip 103KB·0.14초 — 영역별 조회 없이 전체를 한 번 받는 방식을 유지한다(브라우저로는 web 서버가 페이지에 담아 압축해 보낸다). 같은 단지 칸은 좌표가 같아 121곳에 297개가 포개진다(한 곳 최대 12개, 좌표가 같으면 모두 같은 단지) — 단지 단위 핀으로 바꾸지 않고, web이 가장 가까운 확대 단계에서도 같은 자리 핀을 다른 단계와 같은 'N건' 배지로 묶어 누르면 옆 목록에 그 칸들을 보인다. 남은 것: 핀이 늘면 영역별 조회·좌표 인덱스 GiST | API-114 연계로 실제 건수가 들어올 때 |
| 7 | 정정공고 판별 규칙 검증 | §5 규칙 7은 LH 공고 999건 표본의 정정 묶음으로 세웠다. ①·② 확인(v0.3.13, 2026-11-18 개발 DB) — ① 같은 날 같은 이름의 정정이 아닌 다른 원 공고는 없었다. 겹친 8묶음은 모두 같은 공고의 연속 정정이었고(LH가 "[정정공고]"를 한 번만 붙임) 규칙 7을 고쳤다 ② 정정본 게시일(PAN_DT)은 원 공고와 같고 정정 게시일(PAN_NT_ST_DT)만 늘어난다. 남은 것: ③ 예비자 포함 공급 세대와 신청 인원이 함께 있는 공고 | 신청 인원 화면 정비 때 |
| 8 | 매입임대 건물 위치 | 대부분 건물 이름·시군구만 있어 지도 핀이 없다. 일부 공고(인천 일반 매입임대)는 호별 주소를 주므로 그 주소로 단지를 판별하고 지오코딩한다. 이름으로 지오코딩(카카오 키워드 검색)할지는 정확도를 보고 정한다 주소가 있는 단지는 수집 뒤 카카오 주소 검색으로 좌표를 채운다(규칙 17). 첫 수집(2026-11-10)에서 단지 2,058곳 중 주소가 있는 곳은 953곳이고, 100곳(OK 85·NOT_FOUND 15)을 찾은 직후 카카오가 호출 한도 초과(HTTP 400, code -10)를 돌려줬다 — 카카오 개발자 콘솔에서 이 앱의 로컬 API 일일 한도를 확인하고, 모자라면 실행당 단지 수(2,000)를 한도에 맞춘다 | PR 2 |
| 9 | ~~LH·청약홈 같은 공고 잇기~~ **해결(v0.3.8)** | §5 규칙 19 — 기관·게시일·분류·신혼희망 여부가 같고 지구·블록 열쇠가 겹치는 다른 원천의 공고가 하나뿐이면 잇는다. 실데이터에서 청약홈 66건 중 36건이 LH 공고와 하나씩 이어지고 후보가 여럿인 공고는 없다. 청약홈은 정정을 같은 공고번호에 덮어써 정정 표시가 없어(규칙 18) 정정본이 새 공고로 갈리는 문제는 없다. LH 공공분양은 청약홈 경쟁률이 없다(기관이 직접 접수) | — |
| 10 | ~~시드 단지 별칭~~ **해결(v0.3.4)** | 시드 9곳 이름이 모두 LH '26년 3차 청년 매입임대' 공고의 건물 이름과 완전히 같다. 그 공고는 공급행에 시군구를 주지 않아 시드 별칭의 시군구를 비웠다(§6). '중랑면목동(클래시하우스6차)'처럼 앞부분만 같은 다른 건물이 든든전세 공고에 있어, 완전 일치 규칙(규칙 8)이 필요함도 확인했다 | — |
| 11 | 관심·알림이 가리키는 단위 | 초안의 subscription_marks·subscription_follows(S3)는 목록 한 칸(공고×단지)을 가리킨다. 같은 단지의 다음 공고까지 알리려면 단지 구독(complex 단위)을 따로 둘지, 원천에서 사라진 칸을 지우지 않고 soft delete로 남길지 S3 착수 때 정한다 | S3 착수 전 |
| 12 | 운영 DB의 평면도 | 시드는 운영에서 실행되지 않아, S4(API-122) 전까지 운영에는 평면도·3D가 없다. S4 전에 운영에서 3D를 보여 줘야 하면 시드와 별도로 여러 번 실행해도 같은 결과가 나오는 데이터 이관 작업을 만든다. API 호스팅 결정과 함께 정한다 | API 호스팅 결정 시 |
| 13 | ~~수집 분류 확인~~ **해결(v0.3.9)** | ① 051 공가세대 — 공고명이 '공가세대 일반공급·일반매각'이라 분양(SALE)이 맞다(v0.3.4 확인, 임대보증금 칸은 '공고문 참조'로만 온다). ② 든든전세(공급정보 유형 144, LH가 매입한 주택의 전세형 공급) — 매입임대로 수집한다(사용자 결정 2026-11-11). 사용자 결정의 '전세임대 제외'(13-17, 집주인 주택을 LH가 빌려 다시 빌려주는 유형)와 다른 유형이다 | — |
| 14 | 이름만 같은 다른 건물 | 주소 없이 이름으로 이은 칸(NAME)은 같은 이름의 다른 건물일 수 있다. 평면도를 숨겨 잘못된 3D 노출은 막았지만, 목록에서 같은 단지로 묶이는 문제는 남는다. 수집 후 호별 주소가 있는 공고로 이름 재사용이 같은 건물인지 표본을 확인한다 | PR 2 |
| 15 | ~~면적 정보 없는 주택형만 있는 칸~~ **해결(v0.3.16)** | §5 규칙 11 ④를 '면적을 아는 주택형(전용면적이나 면적 구간이 있는 행)이 없을 때'로 넓혔다. 실데이터(2026-11-24, 2,870칸): 면적 모르는 주택형만 있는 칸 69개, 그중 단지 면적 범위가 있는 칸 0개 — 지금 결과는 바뀌지 않고, 이후 그런 칸이 들어오면 단지 범위로 걸린다(PR 1 독립 리뷰 지적) | — |
| 16 | 개인정보처리방침 개정 | web /privacy가 '회원가입 없이 이용하는 서비스'라고 안내한다. 회원 기능을 공개하기 전에 수집 항목(이름·이메일·휴대폰·카카오 정보)·보관 기간·처리 위탁(메일 발송 업체)을 반영해 고친다. 가입 동의의 '개인정보 수집·이용 동의' 본문도 아직 없다(/privacy는 처리방침이다) — 함께 쓰고, 본문을 고치면 그 시행일로 terms_versions에 새 버전을 더한다(§4.17). 화면 문구라 사용자 요청으로 한다(초안 §9) | 회원 기능 공개 전 |
| 17 | 회원 정보 보존 기간 | audit_logs·user_agreements·refresh_tokens·탈퇴 회원 정보의 보존 기간(초안 D13). 정해지면 정리 배치와 audit_logs 월 파티션을 둔다. 앱 전용 DB 계정을 나눠 append-only 테이블의 UPDATE·DELETE 권한을 회수하는 일(§5 규칙 26)도 함께 | 법무 확인 후·배포 때 |
| 18 | 카카오 가입 약관 화면 | §5 규칙 24의 두 단계 가입은 web에 가입 토큰을 받은 뒤 약관에 동의하는 단계가 필요하다. 지금 그 화면이 없다 — 가입 화면의 약관 동의(TermsAgreement)를 다시 쓰는 화면을 web 카카오 연결 PR에서 사용자와 정한다(화면 1차 고정 결정) | web 카카오 연결 전 |
| 19 | 관리자 인증 | API-100(관리자 로그인·OTP)·API-199(역할·권한)와 admin_mfa·role_permissions·user_permissions, sync_runs.triggered_by(§4.9)는 관리자 인증 PR에서 이 문서에 더한다 | S1 관리자 인증 착수 시 |
| 20 | IP별 호출 제한 | 로그인 잠금은 회원별이라, 여러 이메일로 돌아가며 가입·로그인을 되풀이하는 요청(argon2 계산 부하·대입)은 막지 못한다. IP별 호출 제한(ERR-012)을 둘지, 둔다면 API와 앞단(리버스 프록시) 가운데 어디에 둘지 정한다 | 배포 전 |

---

## 8. 이행 순서 (PR 1 마이그레이션)

운영 DB에는 아직 데이터가 없고(호스팅 미정), 로컬·CI DB에는 시드만 있다. 그래도 평면도 66건을 잃지 않도록 아래 순서를 지킨다. PR 1에서 1~5는 마이그레이션 `20261102000000_notice_complex_structure`(면적 범위 짝 CHECK는 `20261102000100_area_range_pairs`)가, 6~8은 코드·문서·측정이 맡았다(2026-11-02 — 개발 DB 복사본에 적용해 단지 9곳·평면도 66건이 그대로 이어지고, 빈 DB에서도 처음부터 적용되며, 스키마와 DB 사이 차이가 없음을 확인). **마이그레이션 직후 `pnpm db:seed`를 돌린다** — 마이그레이션이 옛 공고 행으로 만든 단지 9곳은 주소 판별 키·시군구·별칭이 비어 있어, 시드가 채우기 전에 수집기를 돌리면 이 단지들을 찾지 못하고 이름 연결 단지를 새로 만든다.

1. notices·notice_sources·complexes·complex_aliases·sync_runs·sync_failures를 만든다.
2. 지금의 시드 공고 9행으로 complexes 9행을 만든다(id 유지, 이름·주소·좌표·세대 복사, address_key 계산). address_key 계산은 수집기와 같은 함수를 쓴다(SQL로 따로 흉내 내지 않는다 — 시드 스크립트에서 계산).
3. floorplans에 complex_id를 더해 옛 subscription_id 값으로 채우고(id가 같다) NOT NULL로 바꾼 뒤 새 FK(RESTRICT)를 건다. 그다음 옛 FK(`floorplans_subscription_id_fkey`, ON DELETE CASCADE)와 subscription_id를 지운다. **옛 FK를 지우기 전에 subscriptions를 비우면 평면도가 함께 지워진다.**
4. 옛 subscriptions·subscription_units를 지우고 새 구조로 다시 만든다(가짜 공고 데이터 제거 — 사용자 결정). subscription_schedules를 만든다.
5. CHECK·부분 UNIQUE·NULLS NOT DISTINCT·부분 인덱스는 Prisma가 만들지 못해 마이그레이션 SQL에 직접 쓴다(기존 add_code_checks와 같은 방식).
6. 목록·검색·지도·필터 선택지 쿼리를 새 조인으로 옮기고 '평면도 있는 공고만' 조건을 지운다. 필터 선택지의 면적 확인은 목록 조건과 조인한다 — 칸이 없는 단지의 평면도 때문에 눌러도 0건인 선택지가 생기지 않게.
7. /docs/ZIPBODA_api-contract-delta.md를 고친다: `noticeTitle` 추가, `units[].size` null 허용, `supplyType` 의미(공급 유형), '평면도 있는 공고만' 규칙 폐지, 검색 대상 열.
8. /test/perf로 목록·지도 응답 시간을 다시 잰다(미결 5).

---

## 9. S1 구현 순서 (회원·인증)

API를 먼저 만들고 web을 잇는다. API PR마다 정의서와 다른 점을 계약 차이 문서에 적는다.

| PR | 내용 | 저장소 | 먼저 필요한 것 |
|----|------|--------|----------------|
| S1-a | 스키마 — §4.12~4.19 마이그레이션 `20261127000000_s1_auth`(CHECK·append-only 트리거·첫 약관 버전 4행), floorplans 시각을 timestamptz로(§4 머리말) | api | 이 문서 승인(v0.4.1) |
| S1-b | 이메일 가입·로그인·토큰 재발급·로그아웃·내 정보(API-001·002·004·005·008), 인증 가드와 역할 검사, 개인정보 암호화(규칙 20~23·26) | api | 암호화·JWT 키(개발용 .env) |
| S1-c | 비밀번호 재설정 요청·확정(개발용 메일 발송), 프로필 조회·수정(API-090·091)(규칙 25·27) | api | — |
| S1-d | 카카오 로그인·가입 완료(API-003 + 신규)(규칙 24) | api | 카카오 앱 로그인 켜기·동의 항목·리다이렉트 주소 등록(사용자) |
| S1-e | web 연결 — 로그인·가입·비밀번호 찾기·재설정, 헤더 로그인 상태, 마이·프로필. 토큰은 web 서버가 httpOnly 쿠키로 들고 API를 부른다 | web | 미결 18(카카오 약관 화면), API의 프록시 신뢰 설정(web 서버가 대신 부를 때 실제 사용자 IP·User-Agent가 감사 로그·토큰 기록에 남게) |
| S1-f | 관리자 인증(API-100·199, OTP) | api·admin | 미결 19 |
