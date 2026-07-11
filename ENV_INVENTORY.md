# 파이드로스 — 환경변수·외부 서비스 인벤토리

> 실제 값은 절대 이 문서에 적지 않는다. 변수명과 보관 위치만 기록한다.
> 항목이 생기거나 바뀌면 같은 변경의 커밋에서 이 파일을 갱신한다.

## 1. 환경변수 (예정)

| 변수 | 용도 | 보관 위치 |
|------|------|-----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL — **설정됨** | `.env.local`, Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 클라이언트용 키 (신규 publishable key `sb_publishable_…` 값 사용) — **설정됨** | `.env.local`, Vercel |
| `SUPABASE_SECRET_KEY` | 서버 전용 (RLS 우회 — Route Handler에서만. 신규 키 체계 `sb_secret_…`) — 필요 단계에서 추가 | `.env.local`, Vercel |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | 웹 푸시 공개키 | `.env.local`, Vercel |
| `VAPID_PRIVATE_KEY` | 웹 푸시 개인키 (서버 전용) | `.env.local`, Vercel |

(2단계 결제 시 추가: `TOSS_SECRET_KEY`, `TOSS_CLIENT_KEY` 등 — 계약 후 확정)

## 2. 외부 서비스

| 서비스 | 상태 | 비고 |
|--------|------|------|
| Supabase | 생성됨 (2026-07-11) | 프로젝트 `phaidros`. 무료 → 오픈 전 Pro 검토 |
| Vercel | 미생성 | 7단계 배포 시 생성 |
| GitHub 저장소 | 생성됨 (2026-07-11) | `dowooydh/phaidros` |
| 도메인 | 미구매 | 후보: phaedrus.kr |
| FCM (웹 푸시) | 미설정 | 7단계 |
| 토스페이먼츠 | 계약 전 | 2단계. 학원 사업자등록증 필요 |
| 카카오 알림톡 | 미검토 | 2단계 보조 채널 후보 |

## 3. 로컬 개발 요건

- Docker 런타임 필요 (`supabase start`용). 이 환경은 Homebrew colima + docker CLI로 구동 — `colima start` 후 `npm run db:start`.
- **앱 dev는 로컬 Supabase를 본다**: `.env.development.local`(NEXT_PUBLIC_SUPABASE_URL=127.0.0.1:54321)이 `.env.local`(원격)보다 우선. 원격을 dev에서 쓰려면 이 파일을 지우고 원격에 마이그레이션을 push해야 한다.
- DB 워크플로: `npm run db:reset`(마이그레이션+seed 재적용), `npm run db:test`(pgTAP RLS 테스트), `npm run db:types`(타입 생성).
- 원격 반영: `supabase link --project-ref wdprkqiscnlnrvzotiwl` 후 `supabase db push` (아직 미실행 — DB 비밀번호 필요).

## 3-1. 전화번호 인증(SMS)

- 로컬: `config.toml`의 `[auth.sms.test_otp]`에 고정 OTP를 두고, `[auth.sms.twilio]`는 더미로 켜 두었다(실제 발송 없음). `[analytics] enabled=false`(colima vector 마운트 회피).
- **운영: 실제 SMS 프로바이더 필요.** Twilio 등 가맹 후 `SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN`(서버 시크릿) 등을 설정하고 test_otp를 제거해야 실제 학부모 250명이 로그인할 수 있다. 건당 과금.

## 4. 미완료·외부 대기 항목

- 원격 Supabase에 마이그레이션 push (link + db push)
- 도메인 구매 및 Vercel 연결
- 학원 사업자 명의 PG 가맹 계약 (2단계 게이트)
- 학원 공식 카카오 채널 보유 여부 확인 (초대 안내 발송 채널로 활용 가능)
