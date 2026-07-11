-- 6단계: 공지 알림 대상 + 열람 기록·열람률 검증
begin;
set local search_path = public, extensions;
select plan(9);
select tests.seed_core();

-- 전체 공지(081) 알림이 학부모1·2 모두에게 갔는지
select ok(
  exists(select 1 from notifications where type='notice'
    and link like '%00000000-0000-0000-0000-000000000081%'
    and recipient_id='00000000-0000-0000-0000-000000000004'),
  '전체 공지는 학부모1에게 알림이 간다'
);
select ok(
  exists(select 1 from notifications where type='notice'
    and link like '%00000000-0000-0000-0000-000000000081%'
    and recipient_id='00000000-0000-0000-0000-000000000005'),
  '전체 공지는 학부모2에게도 알림이 간다'
);

-- A반 공지(082)는 A반 학부모1에게만 (학부모2 미대상)
select ok(
  not exists(select 1 from notifications where type='notice'
    and link like '%00000000-0000-0000-0000-000000000082%'
    and recipient_id='00000000-0000-0000-0000-000000000005'),
  'A반 공지는 무관한 학부모2에게 알림이 가지 않는다'
);

-- 학부모1이 전체 공지(081) 열람 기록 생성
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select lives_ok(
  $$insert into notice_reads (notice_id, user_id)
    values ('00000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000004')$$,
  '학부모는 자기 열람 기록을 남길 수 있다'
);
select throws_ok(
  $$insert into notice_reads (notice_id, user_id)
    values ('00000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000005')$$,
  '42501', null,
  '남의 열람 기록을 대신 만들 수 없다'
);

-- 열람률: 선생님·관리자만
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004'); -- 학부모
select throws_ok(
  $$select public.notice_read_stats('00000000-0000-0000-0000-000000000081')$$,
  '42501', null,
  '학부모는 열람률을 볼 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001'); -- 관리자
select is(
  (public.notice_read_stats('00000000-0000-0000-0000-000000000081')->>'read')::int,
  1,
  '전체 공지 열람 수는 1이다 (학부모1 열람)'
);
select ok(
  (public.notice_read_stats('00000000-0000-0000-0000-000000000081')->>'total')::int >= 4,
  '전체 공지 대상 수는 학생·학부모 합계다'
);

-- 선생님도 담당 반 공지 열람률 확인
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select is(
  (public.notice_read_stats('00000000-0000-0000-0000-000000000082')->>'total')::int,
  2,
  'A반 공지 대상 수는 학생1+학부모1 = 2'
);

reset role;
select * from finish();
rollback;
