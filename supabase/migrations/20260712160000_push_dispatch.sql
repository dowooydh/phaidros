-- ─────────────────────────────────────────────────────────────
-- 7단계: 인앱 알림 → 웹 푸시 자동 발송 파이프라인
-- notifications insert 시 pg_net으로 앱의 /api/push/dispatch를 호출하고,
-- 라우트가 web-push로 해당 수신자의 구독에 발송한다.
-- 발송 대상 URL/시크릿은 app_config에 두어 환경(로컬/운영)별로 바꾼다.
-- ─────────────────────────────────────────────────────────────

create extension if not exists pg_net;

-- 런타임 설정 (푸시 디스패치 URL·시크릿). 관리자·서버만 접근.
create table public.app_config (
  key text primary key,
  value text not null
);

alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
grant all on public.app_config to service_role;

-- 알림 생성 → 푸시 디스패치 호출 (실패해도 인앱 알림에는 영향 없음)
create or replace function public.dispatch_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select value into v_url from public.app_config where key = 'push_endpoint';
  select value into v_secret from public.app_config where key = 'push_secret';
  if v_url is null then
    return new; -- 설정 전이면 조용히 건너뜀 (인앱 알림은 이미 저장됨)
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', coalesce(v_secret, '')
    ),
    body := jsonb_build_object('notification_id', new.id)
  );
  return new;
end;
$$;

create trigger dispatch_push
  after insert on public.notifications
  for each row execute function public.dispatch_push();
