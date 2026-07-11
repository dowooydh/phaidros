-- RLS 감사(멀티에이전트)에서 재현된 우회 경로 5건의 회귀 방지 테스트
begin;
set local search_path = public, extensions;
select plan(16);
select tests.seed_core();

-- ── 허점 1: 담당 선생님 전화번호 노출 (핵심 전제) ──
-- 이제 phone은 user_contacts에 있고 본인·관리자만 조회 가능하다.
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000004'); -- 학부모1
select results_eq(
  'select count(*) from user_contacts',
  array[1::bigint],
  '학부모는 자기 연락처만 볼 수 있다 (담당 선생님 번호 비노출)'
);
select is_empty(
  $$select phone from user_contacts where user_id = '00000000-0000-0000-0000-000000000002'$$,
  '학부모는 담당 선생님(김선생)의 전화번호를 볼 수 없다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006'); -- 학생1
select is_empty(
  $$select phone from user_contacts where user_id = '00000000-0000-0000-0000-000000000002'$$,
  '학생은 담당 선생님의 전화번호를 볼 수 없다'
);
select results_eq(
  $$select phone from user_contacts where user_id = '00000000-0000-0000-0000-000000000006'$$,
  array['010-0000-0006'],
  '학생은 자기 전화번호는 볼 수 있다'
);

select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000001'); -- 관리자
select results_eq(
  'select count(*) from user_contacts',
  array[10::bigint],
  '관리자는 전체 연락처를 볼 수 있다 (학원 운영상 필요)'
);

-- ── 허점 2: 숙제 재지정(retarget) ──
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000002'); -- 선생님1(A반)
-- 작성자 본인이라 USING은 통과하지만 with check가 담당 범위를 막아 에러가 난다.
select throws_ok(
  $$update homeworks set class_id = null, student_id = '00000000-0000-0000-0000-000000000013'
    where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null,
  '선생님은 자기 숙제를 담당 아닌 학생에게 재지정할 수 없다'
);
select throws_ok(
  $$update homeworks set class_id = '00000000-0000-0000-0000-000000000022'
    where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null,
  '선생님은 자기 숙제를 담당 아닌 반으로 재지정할 수 없다'
);
select lives_ok(
  $$update homeworks set title = '제목 수정'
    where id = '00000000-0000-0000-0000-000000000051'$$,
  '담당 범위 안에서의 정상 수정은 허용된다'
);

-- ── 허점 3: 출결 checked_by 위조 (UPDATE 경로) ──
select throws_ok(
  $$update attendance set checked_by = '00000000-0000-0000-0000-000000000009'
    where id = '00000000-0000-0000-0000-000000000041'$$,
  '42501', null,
  '선생님은 출결 수정 시 체크 담당자를 남으로 위조할 수 없다'
);
select lives_ok(
  $$update attendance set note = '정상 수정', checked_by = '00000000-0000-0000-0000-000000000002'
    where id = '00000000-0000-0000-0000-000000000041'$$,
  '본인을 checked_by로 두는 정상 수정은 허용된다'
);

-- ── 허점 4: 학생이 확인 완료된 제출물을 되돌림 ──
-- 선생님1이 제출물 061을 확인 완료 처리
select lives_ok(
  $$update submissions set status = 'confirmed', teacher_comment = '통과'
    where id = '00000000-0000-0000-0000-000000000061'$$,
  '선생님1은 담당 제출물을 확인 완료할 수 있다'
);
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000006'); -- 학생1(제출자)
select is_empty(
  $$update submissions set status = 'resubmitted', files = '["몰래교체.jpg"]'::jsonb
    where id = '00000000-0000-0000-0000-000000000061' returning 1$$,
  '학생은 확인 완료된 제출물을 되돌려 파일을 교체할 수 없다'
);
select is_empty(
  $$delete from submissions where id = '00000000-0000-0000-0000-000000000061' returning 1$$,
  '학생은 확인 완료된 제출물을 삭제할 수 없다 (코멘트·이력 보존)'
);

-- 검토 전(submitted) 제출물은 학생이 철회할 수 있다
select tests.authenticate_as('aaaaaaaa-0000-0000-0000-000000000008'); -- 학생3
select lives_ok(
  $$delete from submissions where id = '00000000-0000-0000-0000-000000000062'$$,
  '학생은 검토 전(submitted) 자기 제출물은 철회할 수 있다'
);

-- ── 허점 5: 미가입 인증 토큰의 전체 공지 열람 ──
-- users 행이 없는(가입 전) auth 계정을 흉내낸다.
select tests.authenticate_as('bbbbbbbb-0000-0000-0000-000000000000');
select results_eq(
  'select count(*) from notices',
  array[0::bigint],
  '학원 미가입 인증 토큰은 전체 공지도 볼 수 없다'
);
select is_empty(
  'select id from users',
  '미가입 토큰은 어떤 사용자 정보도 볼 수 없다'
);

reset role;
select * from finish();
rollback;
