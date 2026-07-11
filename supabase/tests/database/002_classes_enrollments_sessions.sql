-- 절대 규칙 2 — classes / enrollments / sessions 접근 범위
begin;
set local search_path = public, extensions;
select plan(20);
select tests.seed_core();

-- ── 조회 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from classes', array[1::bigint],
  '선생님1은 담당 반(A반)만 본다');
select results_eq('select count(*) from enrollments', array[1::bigint],
  '선생님1은 담당 반의 등록만 본다');
select results_eq('select count(*) from sessions', array[1::bigint],
  '선생님1은 담당 반 수업만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select results_eq('select count(*) from classes', array[1::bigint],
  '선생님2는 담당 반(B반)만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq('select count(*) from classes', array[1::bigint],
  '학생1은 자기 반(A반)만 본다');
select results_eq('select count(*) from enrollments', array[1::bigint],
  '학생1은 자기 등록만 본다');
select results_eq('select count(*) from sessions', array[1::bigint],
  '학생1은 자기 반 수업만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from classes', array[2::bigint],
  '학부모1은 자녀들이 다니는 반(A·B)만 본다');
select results_eq('select count(*) from enrollments', array[2::bigint],
  '학부모1은 자녀 등록 2건만 본다');
select results_eq('select count(*) from sessions', array[2::bigint],
  '학부모1은 자녀 반 수업만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');
select results_eq('select count(*) from classes', array[1::bigint],
  '학부모2는 자녀 반(B반)만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select results_eq('select count(*) from classes', array[3::bigint],
  '관리자는 전체 반을 본다');
select results_eq('select count(*) from enrollments', array[4::bigint],
  '관리자는 전체 등록을 본다');

-- ── 쓰기 제한 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select throws_ok(
  $$insert into enrollments (student_id, class_id)
    values ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000022')$$,
  '42501', null,
  '학생은 반 등록을 만들 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select throws_ok(
  $$insert into sessions (class_id, session_date)
    values ('00000000-0000-0000-0000-000000000021', current_date + 1)$$,
  '42501', null,
  '학부모는 수업을 만들 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into sessions (id, class_id, session_date, start_time)
    values ('00000000-0000-0000-0000-000000000033', '00000000-0000-0000-0000-000000000021', current_date + 1, '18:00')$$,
  '선생님1은 담당 반(A반) 수업을 만들 수 있다'
);
select throws_ok(
  $$insert into sessions (class_id, session_date)
    values ('00000000-0000-0000-0000-000000000022', current_date + 1)$$,
  '42501', null,
  '선생님1은 다른 반(B반) 수업을 만들 수 없다'
);
select throws_ok(
  $$insert into classes (name, teacher_id)
    values ('무단 개설반', '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님은 반을 만들 수 없다'
);
select is_empty(
  $$update classes set name = '이름 변경' where id = '00000000-0000-0000-0000-000000000021' returning 1$$,
  '선생님도 반 정보 수정은 불가(관리자 전용)'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok(
  $$insert into classes (id, name, teacher_id)
    values ('00000000-0000-0000-0000-000000000024', '신설반', '00000000-0000-0000-0000-000000000009')$$,
  '관리자는 반을 만들 수 있다'
);

reset role;
select * from finish();
rollback;
