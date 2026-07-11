# 파이드로스 — 학원 관리 시스템 (PWA)

수학학원 파이드로스의 학원-가정 소통 앱. 선생님 개인 번호 노출 없이
숙제·출결·수업/상담일지·공지를 한 곳에서 관리한다. (1단계 MVP 코드 완료)

- 기능 명세: [학원관리시스템_기획서_v1.md](./학원관리시스템_기획서_v1.md)
- 에이전트 규칙·현재 상태: `CLAUDE.md`, `AGENT_CONTEXT.md`
- 환경변수·배포 절차: `ENV_INVENTORY.md`

## 기술 스택

- Next.js 16 (App Router) + TypeScript strict
- Tailwind CSS v4 + shadcn/ui, Pretendard
- Supabase (Auth · PostgreSQL/RLS · Storage · Realtime), 접근 제어는 전부 RLS로 강제
- Serwist(PWA) + Web Push(VAPID), 배포: Vercel + Supabase 클라우드

## 구현된 기능 (MVP)

1. **인증·온보딩** — 전화번호 OTP 로그인, 관리자 학생 등록 → 초대코드 → 학부모 자녀 연결, 역할별 홈 분기
2. **출결·캘린더·알림** — 선생님 명단 탭 체크 → 학부모 인앱 알림, 월간 색상 캘린더, 알림함
3. **수업·상담일지** — 반/학생 단위, 상담일지 공개범위(학부모 공개/내부용), 내부용은 RLS로 완전 차단
4. **숙제** — 등록, 사진 브라우저 압축 후 Storage 제출(서명 URL), 확인/다시제출, 제출 현황 그리드
5. **공지** — 전체/반/학년 대상, 상단 고정, 캘린더 연동, 열람률
6. **관리자 대시보드** — PC 레이아웃, 계정 관리·현황·오늘 출결 요약
7. **PWA** — 오프라인 셸, 홈 화면 추가 안내, 웹 푸시

## 시작하기 (로컬)

```bash
# 1) 로컬 Supabase (Docker 필요)
npm run db:start        # supabase start
npm run db:reset        # 마이그레이션 + seed 적용
npm run db:test         # pgTAP RLS 테스트 (196개)

# 2) 앱
cp .env.example .env.local          # 원격 배포용 값 (선택)
# 로컬 개발은 .env.development.local이 로컬 Supabase를 가리킨다 (ENV_INVENTORY 참고)
npm run dev                         # http://localhost:3000
```

로컬 로그인 테스트 계정(전화번호 / OTP): 원장 `010-1234-9999 / 109999`,
김선생 `010-1234-0009 / 100009`. 학생·학부모는 관리자 화면에서 등록 → 초대코드로 연결.

- `npm run build` — 프로덕션 빌드 (`next build --webpack`, Serwist SW 생성)
- `npm run typecheck` / `npm run lint` — 타입·린트 검사
- 서비스워커는 프로덕션 빌드에서만 등록된다 (개발 모드는 비활성)

## 폴더 구조

```
src/
  app/
    (auth)/           # 로그인·온보딩·초대링크(join)
    (tabs)/           # 학생·학부모·선생님 모바일 셸 (홈·캘린더·역할탭·더보기)
    admin/            # 관리자 PC 대시보드
    api/push/         # 웹 푸시 디스패치
    sw.ts             # Serwist 서비스워커
  components/         # ui(shadcn) · layout · attendance · logs · homework · notices · pwa · auth
  lib/                # supabase(client/server/admin/proxy) · auth · attendance · homework · notices · push
supabase/
  migrations/         # 스키마 + RLS + 트리거
  tests/database/     # pgTAP RLS 테스트
  seed.sql            # 로컬 개발용 시드
```

## 배포

`ENV_INVENTORY.md` §4 참고 — Vercel 임포트, 환경변수, `supabase db push`, 운영 VAPID·SMS·도메인 설정.
