-- ─────────────────────────────────────────────────────────────
-- 2단계: 초대코드 온보딩 (기획서 §8)
-- 관리자가 학생을 등록하면 가입 코드가 생성되고,
-- 학부모/학생이 전화번호 인증 후 코드를 입력해 계정을 연결한다.
-- 선생님 개인 번호는 어디에도 등장하지 않는다.
-- ─────────────────────────────────────────────────────────────

create type public.invite_purpose as enum (
  'link_self',   -- 학생/선생님 본인 계정 연결 (미리 등록된 users 행에 auth 계정 연결)
  'link_parent'  -- 학부모가 대상 학생의 보호자로 연결
);

create table public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  purpose public.invite_purpose not null,
  -- 항상 미리 등록된 users 행을 가리킨다.
  --  link_self  → 이 users 행에 auth 계정을 연결
  --  link_parent→ 이 users(학생) 행의 보호자로 연결
  target_user_id uuid not null references public.users (id) on delete cascade,
  created_by uuid not null references public.users (id),
  expires_at timestamptz not null default (now() + interval '30 days'),
  used_at timestamptz,
  used_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create index invite_codes_target_idx on public.invite_codes (target_user_id);
create index invite_codes_code_idx on public.invite_codes (code);

-- ── 짧은 초대코드 생성 (사람이 옮겨적기 쉬운 8자, 혼동 문자 제외) ──
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- I,O,0,1 제외
  result text;
  i int;
begin
  loop
    result := '';
    for i in 1..8 loop
      result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.invite_codes where code = result);
  end loop;
  return result;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 미리보기: 로그인 전 join 화면에서 "누구의 보호자로 연결되는지" 안내.
-- 민감정보(전화번호 등)는 반환하지 않고 이름·목적만 준다. anon 실행 허용.
-- ─────────────────────────────────────────────────────────────
create or replace function public.preview_invite_code(p_code text)
returns table (
  valid boolean,
  purpose public.invite_purpose,
  target_name text,
  reason text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_row public.invite_codes;
  v_name text;
begin
  select * into v_row from public.invite_codes where code = p_code;
  if v_row.id is null then
    return query select false, null::public.invite_purpose, null::text, '존재하지 않는 코드입니다'::text;
    return;
  end if;
  if v_row.used_at is not null then
    return query select false, v_row.purpose, null::text, '이미 사용된 코드입니다'::text;
    return;
  end if;
  if v_row.expires_at <= now() then
    return query select false, v_row.purpose, null::text, '만료된 코드입니다'::text;
    return;
  end if;
  select u.name into v_name from public.users u where u.id = v_row.target_user_id;
  return query select true, v_row.purpose, v_name, null::text;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 코드 사용: 전화번호 인증(auth) 후 호출. 계정을 연결한다.
-- SECURITY DEFINER로 RLS를 우회해 원자적으로 처리하되,
-- auth.uid() 기준으로만 현재 로그인 사용자에게 연결한다.
-- ─────────────────────────────────────────────────────────────
create or replace function public.redeem_invite_code(p_code text, p_name text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_auth uuid := auth.uid();
  v_row public.invite_codes;
  v_phone text;
  v_parent_id uuid;
  v_student_id uuid;
  v_role public.user_role;
begin
  if v_auth is null then
    raise exception '로그인 후 이용해 주세요' using errcode = '28000';
  end if;

  select * into v_row from public.invite_codes where code = p_code for update;
  if v_row.id is null then
    raise exception '존재하지 않는 코드입니다' using errcode = 'P0001';
  end if;
  if v_row.used_at is not null then
    raise exception '이미 사용된 코드입니다' using errcode = 'P0001';
  end if;
  if v_row.expires_at <= now() then
    raise exception '만료된 코드입니다' using errcode = 'P0001';
  end if;

  select phone into v_phone from auth.users where id = v_auth;

  if v_row.purpose = 'link_self' then
    -- 미리 등록된 학생/선생님 행에 현재 auth 계정을 연결
    update public.users
      set auth_user_id = v_auth
      where id = v_row.target_user_id and auth_user_id is null
      returning role into v_role;
    if not found then
      raise exception '이미 연결된 계정입니다' using errcode = 'P0001';
    end if;
    -- 연락처(전화번호) 저장/갱신
    insert into public.user_contacts (user_id, phone)
      values (v_row.target_user_id, v_phone)
      on conflict (user_id) do update set phone = excluded.phone;

  elsif v_row.purpose = 'link_parent' then
    -- 현재 사용자를 학부모로 확보 (없으면 생성)
    select id, role into v_parent_id, v_role
      from public.users where auth_user_id = v_auth;
    if v_parent_id is null then
      insert into public.users (auth_user_id, name, role)
        values (v_auth, coalesce(nullif(trim(p_name), ''), '학부모'), 'parent')
        returning id into v_parent_id;
      insert into public.user_contacts (user_id, phone)
        values (v_parent_id, v_phone)
        on conflict (user_id) do update set phone = excluded.phone;
    elsif v_role <> 'parent' then
      raise exception '학부모 계정이 아닙니다' using errcode = 'P0001';
    end if;
    -- 대상 학생과 연결
    select id into v_student_id from public.students where user_id = v_row.target_user_id;
    if v_student_id is null then
      raise exception '대상 학생을 찾을 수 없습니다' using errcode = 'P0001';
    end if;
    insert into public.parent_student (parent_id, student_id)
      values (v_parent_id, v_student_id)
      on conflict do nothing;
  end if;

  update public.invite_codes
    set used_at = now(), used_by = v_auth
    where id = v_row.id;

  return jsonb_build_object('ok', true, 'purpose', v_row.purpose);
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 관리자 액션: 학생 등록 + 초대코드 발급 (원자적).
-- 여러 테이블에 걸친 작업이라 함수로 묶고, 최상단에서 is_admin을 강제한다.
-- ─────────────────────────────────────────────────────────────
create or replace function public.admin_register_student(
  p_name text,
  p_school text default null,
  p_grade smallint default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app.current_user_id();
  v_user_id uuid;
  v_self_code text;
  v_parent_code text;
begin
  if not app.is_admin() then
    raise exception '관리자만 학생을 등록할 수 있습니다' using errcode = '42501';
  end if;
  if nullif(trim(p_name), '') is null then
    raise exception '학생 이름을 입력해 주세요' using errcode = 'P0001';
  end if;

  insert into public.users (name, role) values (trim(p_name), 'student')
    returning id into v_user_id;
  insert into public.students (user_id, school, grade)
    values (v_user_id, nullif(trim(p_school), ''), p_grade);

  v_self_code := public.generate_invite_code();
  insert into public.invite_codes (code, purpose, target_user_id, created_by)
    values (v_self_code, 'link_self', v_user_id, v_admin);

  v_parent_code := public.generate_invite_code();
  insert into public.invite_codes (code, purpose, target_user_id, created_by)
    values (v_parent_code, 'link_parent', v_user_id, v_admin);

  return jsonb_build_object(
    'student_user_id', v_user_id,
    'self_code', v_self_code,
    'parent_code', v_parent_code
  );
end;
$$;

-- 대상 사용자에게 초대코드를 추가 발급 (예: 둘째 학부모, 재발급, 선생님 계정 연결)
create or replace function public.admin_new_invite(
  p_target_user_id uuid,
  p_purpose public.invite_purpose
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app.current_user_id();
  v_code text;
begin
  if not app.is_admin() then
    raise exception '관리자만 초대코드를 발급할 수 있습니다' using errcode = '42501';
  end if;
  if not exists (select 1 from public.users where id = p_target_user_id) then
    raise exception '대상 사용자를 찾을 수 없습니다' using errcode = 'P0001';
  end if;
  v_code := public.generate_invite_code();
  insert into public.invite_codes (code, purpose, target_user_id, created_by)
    values (v_code, p_purpose, p_target_user_id, v_admin);
  return v_code;
end;
$$;

-- 선생님 계정 등록 (미리 users 행 생성 + 본인 연결 코드 발급)
create or replace function public.admin_register_teacher(p_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app.current_user_id();
  v_user_id uuid;
  v_code text;
begin
  if not app.is_admin() then
    raise exception '관리자만 선생님을 등록할 수 있습니다' using errcode = '42501';
  end if;
  if nullif(trim(p_name), '') is null then
    raise exception '선생님 이름을 입력해 주세요' using errcode = 'P0001';
  end if;
  insert into public.users (name, role) values (trim(p_name), 'teacher')
    returning id into v_user_id;
  v_code := public.generate_invite_code();
  insert into public.invite_codes (code, purpose, target_user_id, created_by)
    values (v_code, 'link_self', v_user_id, v_admin);
  return jsonb_build_object('teacher_user_id', v_user_id, 'self_code', v_code);
end;
$$;

revoke execute on function public.admin_register_student(text, text, smallint) from anon, public;
grant execute on function public.admin_register_student(text, text, smallint) to authenticated;
revoke execute on function public.admin_new_invite(uuid, public.invite_purpose) from anon, public;
grant execute on function public.admin_new_invite(uuid, public.invite_purpose) to authenticated;
revoke execute on function public.admin_register_teacher(text) from anon, public;
grant execute on function public.admin_register_teacher(text) to authenticated;

-- ── RLS ──
alter table public.invite_codes enable row level security;

-- 테이블 권한 (행 접근은 아래 정책이 통제). anon에는 주지 않는다.
revoke all on public.invite_codes from anon;
grant select, insert, delete on public.invite_codes to authenticated;
grant all on public.invite_codes to service_role;

-- 발급 이력은 관리자·발급자만 조회 (redeem은 definer 함수가 처리하므로 select 불필요)
create policy "관리자·발급자만 초대코드 조회" on public.invite_codes
  for select to authenticated
  using (app.is_admin() or created_by = app.current_user_id());

create policy "초대코드 발급은 관리자만" on public.invite_codes
  for insert to authenticated
  with check (app.is_admin() and created_by = app.current_user_id());

create policy "초대코드 삭제는 관리자만" on public.invite_codes
  for delete to authenticated
  using (app.is_admin());

-- ── 함수 실행 권한 ──
-- preview: 로그인 전(anon)에도 join 화면에서 호출
grant execute on function public.preview_invite_code(text) to anon, authenticated;
-- redeem: 로그인(authenticated) 후에만
revoke execute on function public.redeem_invite_code(text, text) from anon, public;
grant execute on function public.redeem_invite_code(text, text) to authenticated;
-- 코드 생성기는 서버(관리자 액션)에서만
revoke execute on function public.generate_invite_code() from anon, public;
grant execute on function public.generate_invite_code() to authenticated;
