-- 5단계: 숙제 알림 + 미제출 리마인드 검증
begin;
set local search_path = public, extensions;
select plan(8);
select tests.seed_core();

-- 새 개별 숙제 등록 → 학생3(user008)과 학부모2에게 알림
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003'); -- 선생님2(학생3 담당)
select lives_ok(
  $$insert into homeworks (id, student_id, title, due_at, created_by)
    values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000013',
            '오답노트', now() + interval '3 days', '00000000-0000-0000-0000-000000000003')$$,
  '선생님2가 학생3에게 개별 숙제를 낼 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select ok(
  exists(select 1 from notifications where type='homework' and body like '오답노트%'
    and recipient_id='00000000-0000-0000-0000-000000000005'),
  '개별 숙제 등록 시 학부모2에게 알림이 간다'
);
select ok(
  exists(select 1 from notifications where type='homework' and body like '오답노트%'
    and recipient_id='00000000-0000-0000-0000-000000000008'),
  '개별 숙제 등록 시 학생3 본인에게도 알림이 간다'
);

-- 선생님2가 학생3 제출물(062)을 확인 완료 → 학부모2·학생3 알림
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select lives_ok(
  $$update submissions set status='confirmed', teacher_comment='잘했어요'
    where id='00000000-0000-0000-0000-000000000062'$$,
  '선생님2가 담당 제출물을 확인 완료할 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select ok(
  exists(select 1 from notifications where type='homework' and title='숙제 확인 완료'
    and recipient_id='00000000-0000-0000-0000-000000000005'),
  '확인 완료 시 학부모2에게 알림이 간다'
);

-- 미제출 리마인드: A반 숙제(051)는 학생1이 제출(061)했으므로 미제출자 없음 → 0
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002'); -- 선생님1
select is(
  (select public.remind_homework('00000000-0000-0000-0000-000000000051')),
  0,
  '전원 제출한 숙제는 리마인드 대상이 없다'
);
-- 방금 만든 개별 숙제(f1)는 미제출 → 학생3+학부모2 = 2명 리마인드
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000003');
select is(
  (select public.remind_homework('00000000-0000-0000-0000-0000000000f1')),
  2,
  '미제출 개별 숙제는 학생·학부모 2명에게 리마인드'
);

-- 담당 아닌 선생님은 리마인드 불가
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002'); -- 선생님1(학생3 미담당)
select throws_ok(
  $$select public.remind_homework('00000000-0000-0000-0000-0000000000f1')$$,
  '42501', null,
  '담당이 아닌 숙제는 리마인드할 수 없다'
);

reset role;
select * from finish();
rollback;
