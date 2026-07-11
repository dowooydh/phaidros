-- ─────────────────────────────────────────────────────────────
-- 7단계: 웹 푸시 구독 저장 (기획서 §3.6, §7)
-- 브라우저 PushSubscription을 사용자별로 저장한다.
-- 실제 발송은 서버(Route Handler / Edge Function)가 web-push로 수행한다.
-- ─────────────────────────────────────────────────────────────

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;

-- 본인 구독만 관리 (발송은 service_role이 RLS 우회로 조회)
create policy "본인 푸시 구독만 조회" on public.push_subscriptions
  for select to authenticated
  using (user_id = app.current_user_id());

create policy "본인 푸시 구독 생성" on public.push_subscriptions
  for insert to authenticated
  with check (user_id = app.current_user_id());

create policy "본인 푸시 구독 삭제" on public.push_subscriptions
  for delete to authenticated
  using (user_id = app.current_user_id());
