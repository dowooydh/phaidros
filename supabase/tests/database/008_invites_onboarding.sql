-- 2단계: 초대코드 온보딩 함수·정책 검증
begin;
set local search_path = public, extensions;
select plan(17);
select tests.seed_core();

-- 온보딩용 신규 auth 계정 (아직 users 행 없음)
insert into auth.users (id, email) values
  ('cccccccc-0000-0000-0000-000000000001', 'newparent@test.local'),  -- 신규 학부모
  ('cccccccc-0000-0000-0000-000000000002', 'newstudent@test.local'), -- 신입학생 본인
  ('cccccccc-0000-0000-0000-000000000003', 'stranger@test.local');   -- 침입자

-- ── 관리자만 학생 등록 가능 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004'); -- 학부모1
select throws_ok(
  $$select public.admin_register_student('무단학생', null, 7::smallint)$$,
  '42501', null,
  '학부모는 학생을 등록할 수 없다'
);

-- 관리자가 신입학생을 등록하면 초대코드 2개(본인·학부모)가 나온다
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001'); -- 관리자
select public.admin_register_student('신입학생', '중앙중', 7::smallint) as reg \gset
select
  (:'reg'::jsonb)->>'self_code'   as self_code,
  (:'reg'::jsonb)->>'parent_code' as parent_code,
  (:'reg'::jsonb)->>'student_user_id' as student_user_id \gset

select results_eq(
  $$select count(*) from public.invite_codes ic
     join public.users u on u.id = ic.target_user_id
     where u.name = '신입학생'$$,
  array[2::bigint],
  '학생 등록 시 초대코드 2개(본인·학부모)가 발급된다'
);

-- ── preview: 로그인 전에도 대상 이름/목적 확인 ──
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  format($$select valid, target_name from public.preview_invite_code(%L)$$, :'parent_code'),
  $$values (true, '신입학생')$$,
  'preview는 유효한 코드의 대상 학생 이름과 유효성을 준다'
);
select results_eq(
  $$select valid, reason from public.preview_invite_code('NOTACODE')$$,
  $$values (false, '존재하지 않는 코드입니다')$$,
  'preview는 없는 코드를 무효로 알린다'
);

-- ── link_self: 학생 본인 계정 연결 ──
select tests.authenticate_as('cccccccc-0000-0000-0000-000000000002');
select lives_ok(
  format($$select public.redeem_invite_code(%L)$$, :'self_code'),
  '학생 본인이 link_self 코드로 계정을 연결할 수 있다'
);
select results_eq(
  format($$select auth_user_id from public.users where id = %L$$, :'student_user_id'),
  $$values ('cccccccc-0000-0000-0000-000000000002'::uuid)$$,
  '신입학생 users 행에 auth 계정이 연결된다'
);
select results_eq(
  format($$select (public.preview_invite_code(%L)).valid$$, :'self_code'),
  $$values (false)$$,
  '사용된 코드는 더 이상 유효하지 않다'
);
select throws_ok(
  format($$select public.redeem_invite_code(%L)$$, :'self_code'),
  'P0001', null,
  '사용된 코드는 재사용할 수 없다'
);

-- ── link_parent: 신규 학부모 생성 + 자녀 연결 ──
select tests.authenticate_as('cccccccc-0000-0000-0000-000000000001');
select lives_ok(
  format($$select public.redeem_invite_code(%L, '새학부모')$$, :'parent_code'),
  '신규 학부모가 link_parent 코드로 자녀와 연결된다'
);
select results_eq(
  $$select role from public.users where auth_user_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  $$values ('parent'::public.user_role)$$,
  '학부모 users 행이 생성된다'
);
select results_eq(
  $$select count(*) from public.parent_student ps
     join public.users u on u.id = ps.parent_id
     where u.auth_user_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  array[1::bigint],
  '학부모-자녀 연결이 생성된다'
);
select results_eq(
  $$select count(*) from public.students$$,
  array[1::bigint],
  '새 학부모는 연결된 자녀 1명만 조회한다 (RLS 통과)'
);

-- ── 로그인 없이 redeem 불가 ──
reset role;
select set_config('request.jwt.claims', null, true);
select throws_ok(
  format($$select public.redeem_invite_code(%L)$$, :'parent_code'),
  '28000', null,
  '로그인 없이는 코드를 사용할 수 없다'
);

-- ── 초대코드 테이블 RLS ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004'); -- 학부모1
select results_eq(
  $$select count(*) from public.invite_codes$$,
  array[0::bigint],
  '학부모는 초대코드 목록을 볼 수 없다'
);
select throws_ok(
  $$insert into public.invite_codes (code, purpose, target_user_id, created_by)
    values ('HACK1234', 'link_parent', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000004')$$,
  '42501', null,
  '학부모는 초대코드를 발급할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001'); -- 관리자
select ok(
  (select count(*) from public.invite_codes) >= 2,
  '관리자는 발급된 초대코드를 조회할 수 있다'
);

-- 이미 연결된 계정의 코드는 침입자도 재사용할 수 없다
select tests.authenticate_as('cccccccc-0000-0000-0000-000000000003');
select throws_ok(
  format($$select public.redeem_invite_code(%L)$$, :'self_code'),
  'P0001', null,
  '이미 사용된(연결된) 코드는 침입자도 쓸 수 없다'
);

reset role;
select * from finish();
rollback;
