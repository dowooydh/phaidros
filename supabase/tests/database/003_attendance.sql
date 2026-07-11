-- 절대 규칙 1·2 — 출결: 선생님은 담당 수업만 체크, 학부모·학생은 조회만
begin;
set local search_path = public, extensions;
select plan(17);
select tests.seed_core();

-- ── 조회 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from attendance', array[1::bigint],
  '선생님1은 담당 반(A반) 출결만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select results_eq('select count(*) from attendance', array[2::bigint],
  '선생님2는 담당 반(B반) 출결 2건을 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from attendance', array[2::bigint],
  '학부모1은 자기 자녀(학생1·2)의 출결만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');
select results_eq('select count(*) from attendance', array[1::bigint],
  '학부모2는 자녀(학생3) 출결 1건만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq('select count(*) from attendance', array[1::bigint],
  '학생1은 자기 출결만 본다');
select results_eq(
  $$select count(*) from attendance where student_id = '00000000-0000-0000-0000-000000000012'$$,
  array[0::bigint],
  '학생1은 다른 학생의 출결을 볼 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select results_eq('select count(*) from attendance', array[3::bigint],
  '관리자는 전체 출결을 본다');

-- ── 쓰기 제한 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into attendance (id, session_id, student_id, status, checked_by)
    values ('00000000-0000-0000-0000-000000000044',
            '00000000-0000-0000-0000-000000000031',
            '00000000-0000-0000-0000-000000000014',
            'makeup',
            '00000000-0000-0000-0000-000000000002')$$,
  '선생님1은 자기 수업에 보강 학생(타반)을 체크할 수 있다'
);
select throws_ok(
  $$insert into attendance (session_id, student_id, status, checked_by)
    values ('00000000-0000-0000-0000-000000000032',
            '00000000-0000-0000-0000-000000000012',
            'present',
            '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 다른 반(B반) 수업의 출결을 체크할 수 없다'
);
select throws_ok(
  $$insert into attendance (session_id, student_id, status, checked_by)
    values ('00000000-0000-0000-0000-000000000031',
            '00000000-0000-0000-0000-000000000014',
            'present',
            '00000000-0000-0000-0000-000000000003')$$,
  '42501', null,
  '체크 담당자(checked_by)를 남으로 위장할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select throws_ok(
  $$insert into attendance (session_id, student_id, status, checked_by)
    values ('00000000-0000-0000-0000-000000000031',
            '00000000-0000-0000-0000-000000000011',
            'present',
            '00000000-0000-0000-0000-000000000004')$$,
  '42501', null,
  '학부모는 출결을 만들 수 없다'
);
select is_empty(
  $$update attendance set status = 'present' where id = '00000000-0000-0000-0000-000000000041' returning 1$$,
  '학부모는 자녀 출결을 수정할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select is_empty(
  $$update attendance set status = 'present' where id = '00000000-0000-0000-0000-000000000041' returning 1$$,
  '학생은 자기 출결을 수정할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update attendance set note = '5분 지각' where id = '00000000-0000-0000-0000-000000000041'$$,
  '선생님1은 담당 수업 출결을 수정할 수 있다'
);
select is_empty(
  $$update attendance set note = '침입' where id = '00000000-0000-0000-0000-000000000043' returning 1$$,
  '선생님1은 다른 반 출결을 수정할 수 없다'
);
select is_empty(
  $$delete from attendance where id = '00000000-0000-0000-0000-000000000043' returning 1$$,
  '선생님1은 다른 반 출결을 삭제할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select lives_ok(
  $$delete from attendance where id = '00000000-0000-0000-0000-000000000043'$$,
  '선생님2는 담당 반 출결을 삭제할 수 있다'
);

reset role;
select * from finish();
rollback;
