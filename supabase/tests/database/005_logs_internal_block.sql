-- 절대 규칙 3 — 상담일지 '내부용'은 학부모에게 어떤 경우에도 보이지 않는다
-- + 수업/상담일지 작성·조회 범위 (학생은 일지 접근 불가)
begin;
set local search_path = public, extensions;
select plan(19);
select tests.seed_core();

-- ── 학부모1 (자녀: 학생1) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');

select results_eq('select count(*) from logs', array[2::bigint],
  '학부모1에게는 공개 일지 2건(A반 수업일지 + 학생1 공개 상담)만 보인다');

select results_eq(
  $$select count(*) from logs where id = '00000000-0000-0000-0000-000000000073'$$,
  array[0::bigint],
  '절대 규칙 3: 자기 자녀의 것이라도 내부용 상담일지는 학부모에게 차단된다'
);

select results_eq(
  $$select count(*) from logs where id = '00000000-0000-0000-0000-000000000072'$$,
  array[1::bigint],
  '학부모 공개 상담일지는 해당 학부모에게 보인다'
);

-- ── 학부모2 (자녀: 학생3 — 내부용 일지만 존재) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');
select results_eq('select count(*) from logs', array[0::bigint],
  '학부모2는 아무 일지도 볼 수 없다 (자녀 일지가 내부용뿐)');

-- ── 학생: 일지 접근 전면 차단 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq('select count(*) from logs', array[0::bigint],
  '학생1은 자기 상담일지조차 볼 수 없다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008');
select results_eq('select count(*) from logs', array[0::bigint],
  '학생3도 일지를 볼 수 없다');

-- ── 선생님: 담당 범위만 (내부용 포함) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from logs', array[3::bigint],
  '선생님1은 담당 반·담당 학생 일지 3건(내부용 포함)을 본다');
select results_eq(
  $$select count(*) from logs where id = '00000000-0000-0000-0000-000000000074'$$,
  array[0::bigint],
  '선생님1은 담당이 아닌 학생3의 상담일지를 볼 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select results_eq('select count(*) from logs', array[1::bigint],
  '선생님2는 자기가 쓴 학생3 상담일지만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select results_eq('select count(*) from logs', array[4::bigint],
  '관리자는 전체 일지를 본다');

-- ── 작성 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select throws_ok(
  $$insert into logs (type, student_id, body, visibility, author_id)
    values ('counseling', '00000000-0000-0000-0000-000000000013', '침입 상담', 'internal',
            '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 담당이 아닌 학생의 상담일지를 쓸 수 없다'
);
select throws_ok(
  $$insert into logs (type, class_id, body, visibility, author_id)
    values ('class', '00000000-0000-0000-0000-000000000022', '침입 수업일지', 'parent',
            '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 다른 반 수업일지를 쓸 수 없다'
);
select lives_ok(
  $$insert into logs (id, type, student_id, body, visibility, author_id)
    values ('00000000-0000-0000-0000-000000000075', 'counseling',
            '00000000-0000-0000-0000-000000000011', '추가 상담 메모', 'internal',
            '00000000-0000-0000-0000-000000000002')$$,
  '선생님1은 담당 학생의 상담일지를 쓸 수 있다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select throws_ok(
  $$insert into logs (type, student_id, body, visibility, author_id)
    values ('counseling', '00000000-0000-0000-0000-000000000011', '학부모 작성', 'parent',
            '00000000-0000-0000-0000-000000000004')$$,
  '42501', null,
  '학부모는 일지를 쓸 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select throws_ok(
  $$insert into logs (type, student_id, body, visibility, author_id)
    values ('counseling', '00000000-0000-0000-0000-000000000011', '학생 작성', 'parent',
            '00000000-0000-0000-0000-000000000006')$$,
  '42501', null,
  '학생은 일지를 쓸 수 없다'
);

-- ── 수정·삭제 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select is_empty(
  $$update logs set body = '변조' where id = '00000000-0000-0000-0000-000000000072' returning 1$$,
  '다른 선생님의 일지는 수정할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update logs set body = '학생1 상담 (내부용, 수정)' where id = '00000000-0000-0000-0000-000000000073'$$,
  '작성자는 자기 일지를 수정할 수 있다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select is_empty(
  $$update logs set visibility = 'parent' where id = '00000000-0000-0000-0000-000000000071' returning 1$$,
  '학부모는 일지를 수정할 수 없다'
);
select is_empty(
  $$delete from logs where id = '00000000-0000-0000-0000-000000000072' returning 1$$,
  '학부모는 일지를 삭제할 수 없다'
);

reset role;
select * from finish();
rollback;
