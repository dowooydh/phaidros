-- 공지 대상 범위 (전체/반/학년) + 알림함 수신자 격리
begin;
set local search_path = public, extensions;
select plan(22);
select tests.seed_core();

-- ── 공지 조회 범위 ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq('select count(*) from notices', array[3::bigint],
  '학생1(A반·중1)은 전체 + A반 + 중1 공지를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000007');
select results_eq('select count(*) from notices', array[1::bigint],
  '학생2(B반·중2)는 전체 공지만 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008');
select results_eq('select count(*) from notices', array[2::bigint],
  '학생3(B반·중1)은 전체 + 중1 공지를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from notices', array[3::bigint],
  '학부모1은 자녀 기준(A반·중1 포함) 공지를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000005');
select results_eq('select count(*) from notices', array[2::bigint],
  '학부모2는 전체 + 중1 공지를 본다');

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002');
select results_eq('select count(*) from notices', array[3::bigint],
  '선생님은 모든 공지를 본다');

-- ── 공지 작성 범위 ──
select lives_ok(
  $$insert into notices (id, title, body, audience, class_id, created_by)
    values ('00000000-0000-0000-0000-000000000084', 'A반 추가 공지', '내용', 'class',
            '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000002')$$,
  '선생님1은 담당 반 공지를 쓸 수 있다'
);
select throws_ok(
  $$insert into notices (title, body, audience, class_id, created_by)
    values ('B반 침입 공지', '내용', 'class',
            '00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님1은 다른 반 공지를 쓸 수 없다'
);
select throws_ok(
  $$insert into notices (title, body, audience, created_by)
    values ('무단 전체 공지', '내용', 'all', '00000000-0000-0000-0000-000000000002')$$,
  '42501', null,
  '선생님은 전체 공지를 쓸 수 없다 (관리자 전용)'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select throws_ok(
  $$insert into notices (title, body, audience, created_by)
    values ('학생 공지', '내용', 'all', '00000000-0000-0000-0000-000000000006')$$,
  '42501', null,
  '학생은 공지를 쓸 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select is_empty(
  $$update notices set title = '변조' where id = '00000000-0000-0000-0000-000000000081' returning 1$$,
  '학부모는 공지를 수정할 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select lives_ok(
  $$update notices set pinned = true where id = '00000000-0000-0000-0000-000000000081'$$,
  '관리자는 공지를 고정할 수 있다'
);

-- ── 알림함: 수신자 본인만 ──
-- seed_core 트리거 누적(학부모1): 시스템 1 + 출결 2 + 일지 2 + 숙제 2 = 7.
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select results_eq('select count(*) from notifications', array[7::bigint],
  '학부모1은 자기 알림(시스템 1 + 출결 2 + 일지 2 + 숙제 2)만 본다');
select results_eq(
  $$select count(*) from notifications where id = '00000000-0000-0000-0000-000000000092'$$,
  array[0::bigint],
  '남의 알림은 보이지 않는다'
);

-- 출결 알림은 학부모 전용(학생 미수신). 학생은 숙제 알림만 받는다.
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006');
select results_eq(
  $$select count(*) from notifications where type = 'attendance'$$,
  array[0::bigint],
  '학생 본인에게는 출결 알림이 가지 않는다'
);
select results_eq(
  $$select count(*) from notifications where type = 'homework'$$,
  array[1::bigint],
  '학생 본인은 자기 숙제 알림은 받는다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001');
select results_eq('select count(*) from notifications', array[15::bigint],
  '관리자는 전체 알림(시스템 2 + 출결 3 + 일지 2 + 숙제 8)을 본다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004');
select lives_ok(
  $$update notifications set read_at = now() where id = '00000000-0000-0000-0000-000000000091'$$,
  '수신자는 자기 알림을 읽음 처리할 수 있다'
);
select is_empty(
  $$update notifications set read_at = now() where id = '00000000-0000-0000-0000-000000000092' returning 1$$,
  '남의 알림은 읽음 처리할 수 없다'
);
select throws_ok(
  $$insert into notifications (recipient_id, type, title)
    values ('00000000-0000-0000-0000-000000000005', 'system', '위조 알림')$$,
  '42501', null,
  '일반 사용자는 알림을 만들 수 없다'
);
select is_empty(
  $$delete from notifications where id = '00000000-0000-0000-0000-000000000092' returning 1$$,
  '남의 알림은 삭제할 수 없다'
);
select lives_ok(
  $$delete from notifications where id = '00000000-0000-0000-0000-000000000091'$$,
  '자기 알림은 삭제할 수 있다'
);

reset role;
select * from finish();
rollback;
