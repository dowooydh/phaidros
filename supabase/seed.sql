-- ─────────────────────────────────────────────────────────────
-- 로컬 개발용 시드 (supabase db reset 시 자동 적용). 운영에는 반영되지 않는다.
-- test_otp(config.toml)와 전화번호를 맞춰, 아래 번호로 로그인해 볼 수 있다.
--   관리자  010-1234-9999 → OTP 109999
--   김선생  010-1234-0009 → OTP 100009
-- 학생·학부모는 관리자 화면에서 등록하며 온보딩(초대코드)으로 연결한다.
-- ─────────────────────────────────────────────────────────────

-- 전화번호 기반 auth 계정 (GoTrue가 phone으로 조회해 OTP 로그인에 사용).
-- GoTrue는 토큰 문자열 컬럼의 NULL을 스캔하지 못하므로 반드시 ''로 채운다.
insert into auth.users (
  id, instance_id, aud, role, phone, phone_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token,
  is_sso_user, is_anonymous, created_at, updated_at
)
values
  ('dddddddd-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '821012349999', now(),
   '{"provider":"phone","providers":["phone"]}', '{}',
   '', '', '', '', '', '', '', '', false, false, now(), now()),
  ('dddddddd-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '821012340009', now(),
   '{"provider":"phone","providers":["phone"]}', '{}',
   '', '', '', '', '', '', '', '', false, false, now(), now())
on conflict (id) do nothing;

insert into public.users (id, auth_user_id, name, role) values
  ('ee000000-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001', '원장', 'admin'),
  ('ee000000-0000-0000-0000-000000000002', 'dddddddd-0000-0000-0000-000000000002', '김선생', 'teacher')
on conflict (id) do nothing;

insert into public.user_contacts (user_id, phone) values
  ('ee000000-0000-0000-0000-000000000001', '010-1234-9999'),
  ('ee000000-0000-0000-0000-000000000002', '010-1234-0009')
on conflict (user_id) do nothing;

insert into public.classes (id, name, teacher_id, schedule) values
  ('ee000000-0000-0000-0000-000000000101', '중1 심화반', 'ee000000-0000-0000-0000-000000000002', '월·수·금 18:00~20:00'),
  ('ee000000-0000-0000-0000-000000000102', '중2 정규반', 'ee000000-0000-0000-0000-000000000002', '화·목 18:00~20:00')
on conflict (id) do nothing;

-- 로컬 웹 푸시 디스패치 설정 (Docker 컨테이너 → 호스트 dev 서버)
insert into public.app_config (key, value) values
  ('push_endpoint', 'http://host.docker.internal:3456/api/push/dispatch'),
  ('push_secret', 'local-push-secret')
on conflict (key) do update set value = excluded.value;
