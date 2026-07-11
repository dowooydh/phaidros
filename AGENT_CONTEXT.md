# 파이드로스 에이전트 현재 상태

> 마지막 정리: 2026-07-11. 이 파일은 상태 요약이며, 제품 규칙은 `AGENTS.md`, 기능 요구사항은 `학원관리시스템_기획서_v1.md`, 구현 사실은 현재 코드와 git 기록을 우선한다.

## 읽기 순서

1. `AGENTS.md`
2. `학원관리시스템_기획서_v1.md` (기능 SSOT)
3. 이 파일
4. 단계별 작업이면 `클로드코드_작업순서.md`의 해당 단계
5. 환경변수·시크릿·외부 서비스는 `ENV_INVENTORY.md`
6. 작업 영역의 코드·최근 git 기록

## 현재 기준선

- **1단계 MVP(0~7단계) 코드 완료.** 0(세팅)·1(DB+RLS)·2(온보딩)·3(출결)·4(일지)·5(숙제)·6(공지+대시보드)·7(PWA+웹푸시+배포 준비). 남은 것은 **배포 실행**(Vercel 임포트+환경변수, `supabase db push`, 운영 SMS/VAPID/도메인) — 사장님 계정·비밀번호 필요분은 ENV_INVENTORY §3~4 참고. 이후 파일럿(반 1~2개) → 전체 오픈.
- **PWA·웹푸시(7단계)**: Serwist 서비스워커(`src/app/sw.ts`, 프로덕션 빌드에서만 등록 `ServiceWorkerRegister`)에 push·notificationclick 핸들러 + 오프라인 폴백(`/~offline`). 웹푸시 파이프라인: 알림 insert→`dispatch_push` 트리거(pg_net)→`/api/push/dispatch`→web-push. 구독 `push_subscriptions`(RLS), 설정 `app_config`(push_endpoint/secret). 더보기에 `PushToggle`+`InstallGuide`(iOS/Android 홈 화면 추가). `vercel.json`으로 빌드명령 고정. pgTAP 196개 통과. 로컬에서 트리거→라우트 파이프라인 검증 완료(실기기 실제 수신은 미검증).
- **공지·대시보드(6단계)**: 공지 작성(`ComposeNotice`, 관리자=전체/반/학년, 선생님=담당 반, 상단고정·event_date=캘린더연동). `notify_notice` 트리거가 대상자(전체/반/학년)에게 알림. 열람 기록 `notice_reads`, 열람률 `notice_read_stats` RPC(스태프 전용). 사용자 `/notices`(고정 먼저), `/notices/[id]`(열면 열람 기록). 관리자는 `(tabs)`에서 `/admin`으로 리다이렉트되므로 공지 관리·상세는 `/admin/notices`, `/admin/notices/[id]`에 별도. 관리자 대시보드에 오늘 출결 요약·미확인 숙제·최근 공지 추가. **공지 파일 첨부는 미구현(후속)**.
- **숙제(5단계)**: 선생님 반 상세 `숙제` 탭에서 등록(`CreateHomework`)·제출현황 그리드(`SubmissionReview`, 확인/다시제출+코멘트)·미제출 리마인드(`remind_homework` RPC). 학생 `/homework`→상세에서 사진 여러 장 제출: `browser-image-compression`으로 0.5MB/1600px 압축 후 비공개 `homework` 버킷 업로드(`SubmitHomework`), 조회는 서명 URL. 경로 `submissions/{hwId}/{studentId}/{uuid}.jpg`, 접근은 storage.objects RLS. 상태흐름 미제출→제출됨→확인완료/다시제출→재제출→확인완료. `notify_homework`/`notify_submission` 트리거로 학생·학부모 알림. 학부모 `/children`에 숙제 현황 추가. 상태·색은 `src/lib/homework.ts`.
- **일지(4단계)**: 선생님 `/classes/[id]`가 하위탭(출결·수업일지·학생, `ClassSubNav`). 수업일지=반 단위(항상 학부모 공개), 상담일지=학생 단위(작성 시 학부모공개/내부용 선택, `LogForm`). `notify_log` 트리거가 공개 일지에만 학부모 알림 생성(내부용은 알림도 없음). 학부모 `/children`(자녀 현황)에 자녀별 일지 시간순. 내부용 차단은 RLS(005)+알림(010) 테스트 및 UI로 확인.
- **출결/캘린더/알림(3단계)**: 선생님 `/classes`→`/classes/[id]`에서 `ensure_session`으로 오늘 수업 확보 후 명단 탭 체크(`RosterCheck`, attendance upsert). `notify_attendance` 트리거가 체크 즉시 학부모 인앱 알림 생성(같은 상태 재저장은 무시). 학부모·학생 `/calendar` 월간 뷰(출결 색+학원 이벤트, 형제 선택). 알림함 `/notifications`+홈 헤더 종(`NotificationBell`). 색상/라벨은 `src/lib/attendance.ts`. 웹푸시는 7단계.
- **인증/온보딩(2단계)**: 전화번호 OTP 로그인(`src/components/auth/phone-auth.tsx`). 관리자가 `admin_register_student` RPC로 학생 등록 → 초대코드 2개(학부모·본인) 발급 → 학부모가 `/join/[code]`에서 전화 인증 후 `redeem_invite_code`로 자녀 연결. 역할 분기: `src/lib/auth.ts`의 `requireProfile/requireRole`, 관리자→`/admin`(PC), 그 외→`/(tabs)`. 로컬 로그인 테스트 계정: 원장 010-1234-9999(OTP 109999), 김선생 010-1234-0009(100009). 온보딩 검증 계정 010-1234-0001(100001) 등은 config.toml test_otp 참고.
- **로컬 개발 주의**: 앱 dev는 `.env.development.local`로 로컬 Supabase(127.0.0.1:54321)를 가리킨다(원격보다 우선). 원격(.env.local)은 아직 마이그레이션 미반영. 전화 로그인은 config.toml의 test_otp + 더미 twilio로 로컬에서 동작(실제 SMS 아님). analytics(vector) 컨테이너는 colima 호환 위해 비활성.
- **DB**: `supabase/migrations/`에 핵심 스키마(기획서 §5, 결제 3종 제외)와 RLS 정책. 접근 제어 헬퍼는 `app` 스키마(SECURITY DEFINER). 절대 규칙 1~3을 RLS로 강제하고, pgTAP 테스트 143개(`supabase/tests/database/`, 전부 통과)로 차단 검증. 타입은 `src/lib/supabase/database.types.ts`(`npm run db:types`로 재생성). 로컬 개발엔 Docker(colima) + `npm run db:start/db:reset/db:test` 필요.
- **전화번호 프라이버시(핵심 전제)**: RLS는 행 단위라 컬럼을 숨기지 못한다. 그래서 민감 연락처(phone)는 `users`가 아니라 `user_contacts` 테이블에 분리하고 본인·관리자만 조회하게 했다. 앞으로 "관계자에게 행은 보이되 특정 컬럼은 가려야" 하는 경우 같은 패턴(별도 테이블)을 쓸 것. 멀티에이전트 RLS 감사로 재현 확인된 우회 5건(전화번호 노출, 숙제 재지정, 출결 checked_by 위조, 제출물 되돌리기·삭제, 미가입자 공지 열람)을 수정하고 `007_audit_fixes.sql`에 회귀 테스트를 남겼다.
- Supabase 프로젝트(`phaidros`)·GitHub 저장소(`dowooydh/phaidros`) 생성됨. 아직 원격 DB에 마이그레이션 push는 안 함(`supabase link` 후 `supabase db push` 필요). Vercel 프로젝트, 도메인은 미생성.
- 결제(자동 카드 빌링)는 2단계로 확정 보류 — 학원 사업자 명의 PG(토스페이먼츠) 계약이 선행돼야 하며, 1단계에서는 결제 코드를 작성하지 않는다.
- 알림은 1단계에서 인앱 알림함 + 웹 푸시까지. 카카오 알림톡은 2단계 검토 항목.

## 반복 금지·검증 가드

- 학부모·학생 화면을 만들 때 384dp 수준의 실기기 폭과 큰 텍스트 스케일에서 확인한다 (학부모 연령대 고려).
- iOS 웹 푸시는 홈 화면 추가(PWA 설치) 후에만 동작한다 — 푸시 미수신을 버그로 단정하기 전에 설치 여부를 먼저 확인한다.
- RLS 정책을 새로 만들거나 수정하면 반드시 "다른 학부모/학생으로 조회 시 차단"을 테스트로 확인한 뒤 커밋한다.
- 실사용자 대상 알림 일괄 발송, 운영 DB 파괴적 변경은 사용자 확인 후에만 수행한다.

## 외부 대기·결정 항목

- 도메인 구매 (후보: phaedrus.kr)
- Supabase 요금제: 무료로 시작, 전체 오픈(250명) 전 Pro 전환 검토
- 2단계: 학원 사업자등록증 기반 PG 가맹 계약 (토스페이먼츠 빌링)
- 카카오 알림톡 발신 프로필(학원 채널) 등록 여부 — 2단계 검토

## 유지 규칙

프로젝트 구조, 배포 상태, 외부 대기 항목이 크게 바뀌면 같은 변경의 커밋에서 이 파일을 짧게 갱신한다. 완료 이력 전체를 누적하지 말고 다음 작업의 판단에 필요한 현재 상태만 남긴다.
