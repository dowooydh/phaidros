# 파이드로스 — 학원 관리 시스템 (PWA)

수학학원 파이드로스의 학원-가정 소통 앱.
숙제 제출·확인, 출결(캘린더), 수업·상담일지, 공지를 한 곳에서 관리한다.

- 기능 명세: [학원관리시스템_기획서_v1.md](./학원관리시스템_기획서_v1.md)
- 에이전트 규칙·작업 순서: `CLAUDE.md`, `클로드코드_작업순서.md`, `AGENT_CONTEXT.md`

## 기술 스택

- Next.js 16 (App Router) + TypeScript strict
- Tailwind CSS v4 + shadcn/ui, Pretendard
- Supabase (Auth · PostgreSQL/RLS · Storage · Realtime)
- Serwist(PWA), 배포: Vercel + Supabase 클라우드

## 시작하기

```bash
cp .env.example .env.local   # 값 채우기 (ENV_INVENTORY.md 참고)
npm install
npm run dev                  # http://localhost:3000
```

- `npm run build` — 프로덕션 빌드. Serwist(서비스 워커)가 webpack 플러그인이라 `--webpack`으로 빌드한다.
- `npm run lint` — ESLint 검사.
- 개발 모드에서는 서비스 워커가 비활성화된다 (`next.config.ts`).

## 폴더 구조

```
src/
  app/            # App Router — (tabs) 그룹이 하단 탭 4개 셸
    (tabs)/       # 홈 · 캘린더 · 숙제(역할별 핵심) · 더보기
    manifest.ts   # PWA 매니페스트
    sw.ts         # Serwist 서비스 워커
  components/
    ui/           # shadcn/ui 컴포넌트
    layout/       # 탭 바 등 공통 레이아웃
    common/       # 공용 컴포넌트
  lib/
    supabase/     # client(브라우저) · server(RSC/Route Handler) · proxy(세션 갱신)
  proxy.ts        # Next.js proxy(구 middleware) — Supabase 세션 갱신
```
