-- 3단계: 출결 체크 시 학부모 인앱 알림 생성 검증
-- 알림 존재 확인은 RLS의 영향을 받지 않도록 슈퍼유저(reset role)로 센다.
-- 출결 쓰기는 실제 권한(담당 선생님)으로 수행한다.
begin;
set local search_path = public, extensions;
select plan(9);
select tests.seed_core();

-- seed_core는 출결 3건(학생1·2 present, 학생3 late)을 넣으므로 알림도 생성돼 있다.
select results_eq(
  $$select count(*) from notifications where type = 'attendance'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[2::bigint],
  '학부모1은 자녀(학생1·2) 출결 알림 2건을 받는다'
);
select results_eq(
  $$select count(*) from notifications where type = 'attendance'
     and recipient_id = '00000000-0000-0000-0000-000000000005'$$,
  array[1::bigint],
  '학부모2는 자녀(학생3) 출결 알림 1건을 받는다'
);

-- 선생님1이 학생1을 조퇴 처리 → 학부모1 알림 추가
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select public.ensure_session('00000000-0000-0000-0000-000000000021', current_date + 2) as sid \gset
select lives_ok(
  format($$insert into attendance (session_id, student_id, status, checked_by)
    values (%L, '00000000-0000-0000-0000-000000000011', 'early_leave',
            '00000000-0000-0000-0000-000000000002')$$, :'sid'),
  '선생님1이 담당 학생을 조퇴 처리할 수 있다'
);

reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'attendance'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[3::bigint],
  '조퇴 체크로 학부모1 알림이 3건이 된다'
);
select ok(
  exists(
    select 1 from notifications
    where type = 'attendance'
      and recipient_id = '00000000-0000-0000-0000-000000000004'
      and body like '학생1님이%조퇴%'
  ),
  '알림 본문에 학생 이름과 상태가 담긴다'
);

-- 같은 상태로 재저장(메모만)하면 알림이 늘지 않는다
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update attendance set note = '메모만 변경'
    where session_id = '00000000-0000-0000-0000-000000000031'
      and student_id = '00000000-0000-0000-0000-000000000011'$$,
  '출결 메모만 수정할 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'attendance'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[3::bigint],
  '상태 변화 없는 수정은 알림을 추가하지 않는다'
);

-- 상태를 실제로 바꾸면 알림이 추가된다
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select lives_ok(
  $$update attendance set status = 'late'
    where session_id = '00000000-0000-0000-0000-000000000031'
      and student_id = '00000000-0000-0000-0000-000000000011'$$,
  '출결 상태를 지각으로 바꿀 수 있다'
);
reset role;
select set_config('request.jwt.claims', null, true);
select results_eq(
  $$select count(*) from notifications where type = 'attendance'
     and recipient_id = '00000000-0000-0000-0000-000000000004'$$,
  array[4::bigint],
  '상태 변경은 새 알림을 만든다'
);

reset role;
select * from finish();
rollback;
