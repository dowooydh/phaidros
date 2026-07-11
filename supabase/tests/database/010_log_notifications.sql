-- 4단계: 일지 알림 검증. 내부용 상담일지는 알림도 나가지 않는다.
begin;
set local search_path = public, extensions;
select plan(9);
select tests.seed_core();

-- seed_core의 일지: A반 수업일지(parent), 학생1 상담(parent), 학생1 상담(internal), 학생3 상담(internal)
-- 기대 알림:
--   A반 수업일지 → A반 재원 학생1의 학부모1 (1건)
--   학생1 공개 상담 → 학부모1 (1건)
--   내부용 2건 → 알림 없음
select results_eq(
  $$select count(*) from notifications where type = 'log'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[2::bigint],
  '학부모1은 수업일지+공개상담 알림 2건을 받는다'
);
select results_eq(
  $$select count(*) from notifications where type = 'log'
     and recipient_id = '00000000-0000-0000-0000-000000000005'$$,
  array[0::bigint],
  '학부모2는 자녀(학생3) 일지가 내부용뿐이라 알림이 없다'
);
select is_empty(
  $$select 1 from notifications where type = 'log' and body like '%상담%'
     and recipient_id = '00000000-0000-0000-0000-000000000005'$$,
  '내부용 상담일지는 학부모에게 알림을 만들지 않는다'
);

-- 내부용 상담일지를 새로 작성 → 알림 없음
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002'); -- 선생님1(학생1 담당)
select lives_ok(
  $$insert into logs (type, student_id, body, visibility, author_id)
    values ('counseling', '00000000-0000-0000-0000-000000000011', '내부 메모', 'internal',
            '00000000-0000-0000-0000-000000000002')$$,
  '선생님1이 학생1 내부용 상담일지를 쓸 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'log'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[2::bigint],
  '내부용 상담일지는 학부모1 알림을 늘리지 않는다'
);

-- 공개 상담일지를 새로 작성 → 학부모1 알림 +1
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into logs (type, student_id, body, visibility, author_id)
    values ('counseling', '00000000-0000-0000-0000-000000000011', '이번 주 잘했어요', 'parent',
            '00000000-0000-0000-0000-000000000002')$$,
  '선생님1이 학생1 공개 상담일지를 쓸 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'log'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[3::bigint],
  '공개 상담일지는 학부모1 알림을 늘린다'
);

-- 내부용을 공개로 전환 → 알림 발생
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update logs set visibility = 'parent'
    where id = '00000000-0000-0000-0000-000000000073'$$,
  '선생님1이 내부용 상담일지를 공개로 전환할 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'log'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[4::bigint],
  '내부용→공개 전환도 학부모 알림을 만든다'
);

reset role;
select * from finish();
rollback;
