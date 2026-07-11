-- 절대 규칙 1·2 — 숙제·제출물: 등록 범위, 제출 주체, 상태 전이 권한
begin;
set local search_path = public, extensions;
select plan(31);
select tests.seed_core();

-- ── 숙제 조회 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq('select count(*) from homeworks', array[1::bigint],
  '학생1은 자기 반 숙제만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000007');
select results_eq('select count(*) from homeworks', array[1::bigint],
  '학생2는 반 숙제만 보고 같은 반 학생3의 개별 숙제는 못 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008');
select results_eq('select count(*) from homeworks', array[2::bigint],
  '학생3은 반 숙제 + 자기 개별 숙제를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from homeworks', array[2::bigint],
  '학부모1은 자녀들 숙제(A반·B반)만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');
select results_eq('select count(*) from homeworks', array[2::bigint],
  '학부모2는 자녀(학생3)의 반·개별 숙제를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from homeworks', array[1::bigint],
  '선생님1은 담당 반 숙제만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select results_eq('select count(*) from homeworks', array[2::bigint],
  '선생님2는 담당 반·담당 학생 숙제를 본다');

-- ── 숙제 등록 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into homeworks (id, class_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-000000000055', '00000000-0000-0000-0000-000000000021',
            'A반 새 숙제', now() + interval '7 days', '00000000-0000-0000-0000-000000000002')$$,
  '선생님1은 담당 반에 숙제를 낼 수 있다'
);
select throws_ok(
  $$insert into homeworks (class_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-000000000022', 'B반 침입 숙제',
            now() + interval '7 days', '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 다른 반에 숙제를 낼 수 없다'
);
select lives_ok(
  $$insert into homeworks (id, student_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-000000000054', '00000000-0000-0000-0000-000000000011',
            '학생1 개별 숙제', now() + interval '7 days', '00000000-0000-0000-0000-000000000002')$$,
  '선생님1은 담당 학생에게 개별 숙제를 낼 수 있다'
);
select throws_ok(
  $$insert into homeworks (student_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-000000000013', '남의 학생 숙제',
            now() + interval '7 days', '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 담당이 아닌 학생에게 숙제를 낼 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select throws_ok(
  $$insert into homeworks (class_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-000000000021', '학생이 낸 숙제',
            now() + interval '7 days', '00000000-0000-0000-0000-000000000006')$$,
  '42501', null,
  '학생은 숙제를 등록할 수 없다'
);

-- ── 제출물 조회 범위 ──
select results_eq('select count(*) from submissions', array[1::bigint],
  '학생1은 자기 제출물만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008');
select results_eq('select count(*) from submissions', array[1::bigint],
  '학생3은 자기 제출물만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from submissions', array[1::bigint],
  '학부모1은 자녀 제출물만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from submissions', array[1::bigint],
  '선생님1은 담당 숙제의 제출물만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select results_eq('select count(*) from submissions', array[1::bigint],
  '선생님2는 담당 숙제의 제출물만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select results_eq('select count(*) from submissions', array[2::bigint],
  '관리자는 전체 제출물을 본다');

-- ── 제출 (학생 본인만, 최초 상태는 submitted) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000007');
select lives_ok(
  $$insert into submissions (id, homework_id, student_id, files)
    values ('00000000-0000-0000-0000-000000000063', '00000000-0000-0000-0000-000000000052',
            '00000000-0000-0000-0000-000000000012', '["s2.jpg"]'::jsonb)$$,
  '학생2는 자기 반 숙제에 제출할 수 있다'
);
select throws_ok(
  $$insert into submissions (homework_id, student_id, files)
    values ('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-000000000013', '["fake.jpg"]'::jsonb)$$,
  '42501', null,
  '학생2는 남(학생3) 명의로 제출할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select throws_ok(
  $$insert into submissions (homework_id, student_id, files)
    values ('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-000000000011', '["x.jpg"]'::jsonb)$$,
  '42501', null,
  '학생1은 자기에게 주어지지 않은 숙제(B반)에 제출할 수 없다'
);
select throws_ok(
  $$insert into submissions (homework_id, student_id, files, status)
    values ('00000000-0000-0000-0000-000000000054', '00000000-0000-0000-0000-000000000011',
            '["x.jpg"]'::jsonb, 'confirmed')$$,
  '42501', null,
  '학생이 제출과 동시에 확인 완료 상태를 만들 수 없다'
);

-- ── 확인/재제출 처리 권한 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update submissions set status = 'confirmed', teacher_comment = '잘했어요'
    where id = '00000000-0000-0000-0000-000000000061'$$,
  '선생님1은 담당 숙제 제출물을 확인 완료할 수 있다'
);
select is_empty(
  $$update submissions set status = 'confirmed' where id = '00000000-0000-0000-0000-000000000062' returning 1$$,
  '선생님1은 다른 반 제출물을 처리할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select lives_ok(
  $$update submissions set status = 'redo_requested', teacher_comment = '3번 다시 풀어오세요'
    where id = '00000000-0000-0000-0000-000000000062'$$,
  '선생님2는 담당 제출물에 다시 제출을 요청할 수 있다'
);
select throws_ok(
  $$update submissions set status = 'confirmed', files = '["변조.jpg"]'::jsonb
    where id = '00000000-0000-0000-0000-000000000062'$$,
  'P0001', null,
  '선생님은 학생 제출 파일을 변조할 수 없다'
);

-- 062는 지금 redo_requested 상태 — 학생3이 재제출할 수 있는 상태에서 권한을 검증한다.
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008');
select throws_ok(
  $$update submissions set status = 'confirmed' where id = '00000000-0000-0000-0000-000000000062'$$,
  '42501', null,
  '학생이 스스로 확인 완료 상태로 바꿀 수 없다'
);
select throws_ok(
  $$update submissions set teacher_comment = '통과 처리' where id = '00000000-0000-0000-0000-000000000062'$$,
  'P0001', null,
  '학생은 선생님 코멘트를 수정할 수 없다'
);
select lives_ok(
  $$update submissions set status = 'resubmitted', files = '["s3_v2.jpg"]'::jsonb
    where id = '00000000-0000-0000-0000-000000000062'$$,
  '학생3은 다시 제출 요청에 대해 재제출할 수 있다'
);
select is_empty(
  $$update submissions set files = '["또바꿈.jpg"]'::jsonb
    where id = '00000000-0000-0000-0000-000000000062' returning 1$$,
  '재제출 이후에는 선생님이 다시 볼 때까지 학생이 더 손댈 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select is_empty(
  $$update submissions set status = 'confirmed' where id = '00000000-0000-0000-0000-000000000061' returning 1$$,
  '학부모는 제출물을 수정할 수 없다'
);

reset role;
select * from finish();
rollback;
