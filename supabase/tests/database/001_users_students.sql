-- 절대 규칙 1·2 + 학생 격리 — users / students / parent_student
begin;
set local search_path = public, extensions;
select plan(18);
select tests.seed_core();

-- ── 학부모1 (자녀: 학생1, 학생2) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');

select results_eq(
  'select count(*) from students',
  array[2::bigint],
  '학부모는 자기 자녀의 학생 레코드만 본다'
);

select results_eq(
  $$select count(*) from students where id = '00000000-0000-0000-0000-000000000013'$$,
  array[0::bigint],
  '학부모는 남의 자녀(학생3)를 볼 수 없다'
);

select results_eq(
  $$select count(*) from users where role = 'student'$$,
  array[2::bigint],
  '학부모에게 보이는 학생 계정은 자기 자녀뿐이다'
);

select results_eq(
  $$select count(*) from users where role = 'teacher'$$,
  array[2::bigint],
  '학부모는 자녀 반 담당 선생님(2명)만 본다 — 무관한 선생님 제외'
);

select is_empty(
  $$update users set name = '해킹' where id = '00000000-0000-0000-0000-000000000006' returning 1$$,
  '학부모는 자녀 계정을 수정할 수 없다'
);

select throws_ok(
  $$update users set role = 'admin' where id = '00000000-0000-0000-0000-000000000004'$$,
  'P0001', null,
  '본인 계정이라도 역할 상승은 차단된다'
);

-- ── 학생1 (A반) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');

select results_eq(
  'select count(*) from students',
  array[1::bigint],
  '학생은 자기 학생 레코드만 본다'
);

select results_eq(
  'select count(*) from users',
  array[2::bigint],
  '학생에게 보이는 계정은 본인과 담당 선생님뿐이다'
);

select results_eq(
  $$select count(*) from users where id = '00000000-0000-0000-0000-000000000007'$$,
  array[0::bigint],
  '학생은 다른 학생의 계정을 볼 수 없다'
);

-- ── 선생님1 (A반 담당) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');

select results_eq(
  'select count(*) from students',
  array[1::bigint],
  '선생님은 담당 반 학생만 본다'
);

select results_eq(
  $$select count(*) from students where id = '00000000-0000-0000-0000-000000000013'$$,
  array[0::bigint],
  '선생님은 다른 반 학생(학생3)을 볼 수 없다'
);

select throws_ok(
  $$insert into users (name, role) values ('무단 계정', 'student')$$,
  '42501', null,
  '선생님은 계정을 만들 수 없다'
);

select throws_ok(
  $$insert into students (user_id, grade) values ('00000000-0000-0000-0000-000000000007', 8)$$,
  '42501', null,
  '선생님은 학생 레코드를 만들 수 없다'
);

-- ── 선생님2 (B반 담당) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');

select results_eq(
  'select count(*) from students',
  array[2::bigint],
  '선생님2는 B반 학생 2명을 본다'
);

-- ── 관리자 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');

select results_eq(
  'select count(*) from students',
  array[4::bigint],
  '관리자는 전체 학생을 본다'
);

-- ── parent_student 연결 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');

select results_eq(
  'select count(*) from parent_student',
  array[2::bigint],
  '학부모1은 자기 연결 2건만 본다'
);

select throws_ok(
  $$insert into parent_student (parent_id, student_id)
    values ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000013')$$,
  '42501', null,
  '학부모가 스스로 남의 자녀를 연결할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');

select results_eq(
  'select count(*) from parent_student',
  array[1::bigint],
  '학부모2는 자기 연결 1건만 본다'
);

reset role;
select * from finish();
rollback;
