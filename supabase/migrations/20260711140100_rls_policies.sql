-- ─────────────────────────────────────────────────────────────
-- RLS 정책 — CLAUDE.md 절대 규칙을 DB 레벨에서 강제한다.
--   1. 학부모는 parent_student로 연결된 자기 자녀 데이터만 조회
--   2. 선생님은 자기 담당 반(classes.teacher_id) 학생만 관리
--   3. 상담일지 '내부용'은 학부모에게 차단
--   + 학생은 다른 학생의 어떤 정보도 볼 수 없다 (기획서 §2)
--
-- 헬퍼 함수는 app 스키마(SECURITY DEFINER)에 둔다.
-- 소유자 권한으로 실행되어 정책 평가 중 RLS 재귀를 피하고,
-- PostgREST에 노출되지 않는다 (노출 스키마는 public뿐).
-- ─────────────────────────────────────────────────────────────

create schema app;

-- ── 현재 사용자 식별 ──
create function app.current_user_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select u.id from public.users u where u.auth_user_id = (select auth.uid());
$$;

create function app.current_user_role()
returns public.user_role
language sql stable security definer
set search_path = ''
as $$
  select u.role from public.users u where u.auth_user_id = (select auth.uid());
$$;

create function app.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select app.current_user_role() = 'admin';
$$;

-- ── 관계 판정 ──
-- 내 학생 레코드인가 (학생 본인)
create function app.is_own_student_record(sid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = sid and s.user_id = app.current_user_id()
  );
$$;

-- 내 자녀인가 (학부모)
create function app.is_parent_of(sid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_student ps
    where ps.student_id = sid and ps.parent_id = app.current_user_id()
  );
$$;

-- 내가 담당하는 반인가 (선생님)
create function app.teaches_class(cid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = cid and c.teacher_id = app.current_user_id()
  );
$$;

-- 내가 담당하는 반에 재원 중인 학생인가 (선생님)
create function app.teaches_student(sid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.classes c on c.id = e.class_id
    where e.student_id = sid
      and e.status = 'active'
      and c.teacher_id = app.current_user_id()
  );
$$;

-- 해당 수업(session)이 내 담당 반의 수업인가 (선생님)
create function app.teaches_session(session_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sessions s
    where s.id = session_id and app.teaches_class(s.class_id)
  );
$$;

-- 내가 등록된 반인가 (학생 본인)
create function app.is_enrolled_in(cid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.students s on s.id = e.student_id
    where e.class_id = cid
      and e.status = 'active'
      and s.user_id = app.current_user_id()
  );
$$;

-- 내 자녀가 등록된 반인가 (학부모)
create function app.has_child_in(cid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.parent_student ps on ps.student_id = e.student_id
    where e.class_id = cid
      and e.status = 'active'
      and ps.parent_id = app.current_user_id()
  );
$$;

-- 대상 users 행이 내 자녀의 계정인가 (학부모)
create function app.is_guardian_of_user(target_user_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    join public.parent_student ps on ps.student_id = s.id
    where s.user_id = target_user_id
      and ps.parent_id = app.current_user_id()
  );
$$;

-- 대상 users 행이 내 담당 반 학생의 계정인가 (선생님)
create function app.teaches_user(target_user_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.user_id = target_user_id and app.teaches_student(s.id)
  );
$$;

-- 대상 users 행이 내(또는 내 자녀) 반 담당 선생님인가 (학생·학부모)
create function app.is_my_teacher(target_user_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.teacher_id = target_user_id
      and (app.is_enrolled_in(c.id) or app.has_child_in(c.id))
  );
$$;

-- 해당 학년이 나(학생) 또는 내 자녀(학부모)의 학년인가
create function app.related_to_grade(g smallint)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.grade = g
      and (
        s.user_id = app.current_user_id()
        or app.is_parent_of(s.id)
      )
  );
$$;

-- 이 숙제가 내 담당인가 (선생님: 반 숙제 또는 내 담당 학생의 개별 숙제)
create function app.teaches_homework(hid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.homeworks h
    where h.id = hid
      and (
        h.created_by = app.current_user_id()
        or (h.class_id is not null and app.teaches_class(h.class_id))
        or (h.student_id is not null and app.teaches_student(h.student_id))
      )
  );
$$;

-- 이 숙제가 나(학생)에게 주어진 숙제인가
create function app.homework_is_for_me(hid uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.homeworks h
    where h.id = hid
      and (
        (h.class_id is not null and app.is_enrolled_in(h.class_id))
        or (h.student_id is not null and app.is_own_student_record(h.student_id))
      )
  );
$$;

-- app 스키마는 authenticated만 실행 가능
revoke all on all functions in schema app from public, anon;
grant usage on schema app to authenticated;
grant execute on all functions in schema app to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 민감 컬럼 보호 트리거
-- ─────────────────────────────────────────────────────────────

-- users.role / status / auth_user_id 는 관리자·서버만 변경
create function public.protect_user_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin', 'supabase_auth_admin')
     or app.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.auth_user_id is distinct from old.auth_user_id then
    raise exception '역할·상태·계정 연결은 관리자만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;

create trigger protect_user_columns before update on public.users
  for each row execute function public.protect_user_columns();

-- submissions: 학생은 선생님 코멘트를, 선생님은 제출 파일을 건드릴 수 없다
create function public.protect_submission_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin')
     or app.is_admin() then
    return new;
  end if;
  if new.homework_id <> old.homework_id or new.student_id <> old.student_id then
    raise exception '제출물의 숙제·학생 연결은 변경할 수 없습니다';
  end if;
  if app.current_user_role() = 'student'
     and new.teacher_comment is distinct from old.teacher_comment then
    raise exception '선생님 코멘트는 학생이 수정할 수 없습니다';
  end if;
  if app.current_user_role() = 'teacher'
     and new.files is distinct from old.files then
    raise exception '제출 파일은 학생만 수정할 수 있습니다';
  end if;
  return new;
end;
$$;

create trigger protect_submission_columns before update on public.submissions
  for each row execute function public.protect_submission_columns();

-- ─────────────────────────────────────────────────────────────
-- RLS 활성화 — 로그인 필수 앱이므로 anon에게는 아무 정책도 주지 않는다.
-- ─────────────────────────────────────────────────────────────

alter table public.users enable row level security;
alter table public.user_contacts enable row level security;
alter table public.students enable row level security;
alter table public.parent_student enable row level security;
alter table public.classes enable row level security;
alter table public.enrollments enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.homeworks enable row level security;
alter table public.submissions enable row level security;
alter table public.logs enable row level security;
alter table public.notices enable row level security;
alter table public.notifications enable row level security;

-- 테이블 권한: 로그인 필수 앱이므로 anon에게는 아무것도 주지 않는다.
-- 행 단위 접근은 아래 RLS 정책이 통제한다.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- ── users ──
create policy "본인·관리자·담당 관계자만 조회" on public.users
  for select to authenticated
  using (
    auth_user_id = (select auth.uid())
    or app.is_admin()
    or app.is_guardian_of_user(id)   -- 학부모 → 자녀 계정
    or app.teaches_user(id)          -- 선생님 → 담당 반 학생 계정
    or app.is_my_teacher(id)         -- 학생·학부모 → 담당 선생님 (이름 표시용)
  );

create policy "계정 등록은 관리자만" on public.users
  for insert to authenticated
  with check (app.is_admin());

create policy "본인 또는 관리자만 수정" on public.users
  for update to authenticated
  using (app.is_admin() or auth_user_id = (select auth.uid()))
  with check (app.is_admin() or auth_user_id = (select auth.uid()));

create policy "계정 삭제는 관리자만" on public.users
  for delete to authenticated
  using (app.is_admin());

-- ── user_contacts (전화번호 등 민감 연락처) ──
-- 절대 규칙의 전제: 선생님 개인 번호는 본인·관리자만 볼 수 있다.
create policy "본인·관리자만 연락처 조회" on public.user_contacts
  for select to authenticated
  using (app.is_admin() or user_id = app.current_user_id());

create policy "연락처 등록은 관리자만" on public.user_contacts
  for insert to authenticated
  with check (app.is_admin());

create policy "본인·관리자만 연락처 수정" on public.user_contacts
  for update to authenticated
  using (app.is_admin() or user_id = app.current_user_id())
  with check (app.is_admin() or user_id = app.current_user_id());

create policy "연락처 삭제는 관리자만" on public.user_contacts
  for delete to authenticated
  using (app.is_admin());

-- ── students ──
create policy "본인·학부모·담당 선생님·관리자만 조회" on public.students
  for select to authenticated
  using (
    app.is_admin()
    or app.is_own_student_record(id)
    or app.is_parent_of(id)
    or app.teaches_student(id)
  );

create policy "학생 등록은 관리자만" on public.students
  for insert to authenticated
  with check (app.is_admin());

create policy "학생 정보 수정은 관리자만" on public.students
  for update to authenticated
  using (app.is_admin())
  with check (app.is_admin());

create policy "학생 삭제는 관리자만" on public.students
  for delete to authenticated
  using (app.is_admin());

-- ── parent_student ──
create policy "학부모 본인 연결만 조회" on public.parent_student
  for select to authenticated
  using (app.is_admin() or parent_id = app.current_user_id());

create policy "자녀 연결 등록은 관리자만" on public.parent_student
  for insert to authenticated
  with check (app.is_admin());

create policy "자녀 연결 수정은 관리자만" on public.parent_student
  for update to authenticated
  using (app.is_admin())
  with check (app.is_admin());

create policy "자녀 연결 삭제는 관리자만" on public.parent_student
  for delete to authenticated
  using (app.is_admin());

-- ── classes ──
create policy "관련자만 반 조회" on public.classes
  for select to authenticated
  using (
    app.is_admin()
    or teacher_id = app.current_user_id()
    or app.is_enrolled_in(id)
    or app.has_child_in(id)
  );

create policy "반 생성은 관리자만" on public.classes
  for insert to authenticated
  with check (app.is_admin());

create policy "반 수정은 관리자만" on public.classes
  for update to authenticated
  using (app.is_admin())
  with check (app.is_admin());

create policy "반 삭제는 관리자만" on public.classes
  for delete to authenticated
  using (app.is_admin());

-- ── enrollments ──
create policy "관련자만 반 등록 조회" on public.enrollments
  for select to authenticated
  using (
    app.is_admin()
    or app.teaches_class(class_id)
    or app.is_own_student_record(student_id)
    or app.is_parent_of(student_id)
  );

create policy "반 편성은 관리자만" on public.enrollments
  for insert to authenticated
  with check (app.is_admin());

create policy "반 편성 수정은 관리자만" on public.enrollments
  for update to authenticated
  using (app.is_admin())
  with check (app.is_admin());

create policy "반 편성 삭제는 관리자만" on public.enrollments
  for delete to authenticated
  using (app.is_admin());

-- ── sessions ──
create policy "관련자만 수업 조회" on public.sessions
  for select to authenticated
  using (
    app.is_admin()
    or app.teaches_class(class_id)
    or app.is_enrolled_in(class_id)
    or app.has_child_in(class_id)
  );

create policy "담당 선생님·관리자만 수업 생성" on public.sessions
  for insert to authenticated
  with check (app.is_admin() or app.teaches_class(class_id));

create policy "담당 선생님·관리자만 수업 수정" on public.sessions
  for update to authenticated
  using (app.is_admin() or app.teaches_class(class_id))
  with check (app.is_admin() or app.teaches_class(class_id));

create policy "담당 선생님·관리자만 수업 삭제" on public.sessions
  for delete to authenticated
  using (app.is_admin() or app.teaches_class(class_id));

-- ── attendance ──
create policy "본인·학부모·담당 선생님·관리자만 출결 조회" on public.attendance
  for select to authenticated
  using (
    app.is_admin()
    or app.teaches_session(session_id)
    or app.is_own_student_record(student_id)
    or app.is_parent_of(student_id)
  );

-- 보강(다른 반 학생이 내 수업에 참석)을 허용해야 하므로
-- 학생의 재원 반 여부는 검사하지 않는다. 수업(session)의 담당 여부가 기준.
create policy "담당 수업만 출결 체크" on public.attendance
  for insert to authenticated
  with check (
    (app.is_admin() or app.teaches_session(session_id))
    and checked_by = app.current_user_id()
  );

create policy "담당 수업만 출결 수정" on public.attendance
  for update to authenticated
  using (app.is_admin() or app.teaches_session(session_id))
  -- 선생님이 수정할 때 checked_by를 남으로 위조하지 못하게 한다 (insert와 동일).
  with check (
    app.is_admin()
    or (app.teaches_session(session_id) and checked_by = app.current_user_id())
  );

create policy "담당 수업만 출결 삭제" on public.attendance
  for delete to authenticated
  using (app.is_admin() or app.teaches_session(session_id));

-- ── homeworks ──
create policy "관련자만 숙제 조회" on public.homeworks
  for select to authenticated
  using (
    app.is_admin()
    or created_by = app.current_user_id()
    or (class_id is not null and (
      app.teaches_class(class_id)
      or app.is_enrolled_in(class_id)
      or app.has_child_in(class_id)
    ))
    or (student_id is not null and (
      app.teaches_student(student_id)
      or app.is_own_student_record(student_id)
      or app.is_parent_of(student_id)
    ))
  );

create policy "담당 반·담당 학생에게만 숙제 등록" on public.homeworks
  for insert to authenticated
  with check (
    created_by = app.current_user_id()
    and (
      app.is_admin()
      or (
        app.current_user_role() = 'teacher'
        and (
          (class_id is not null and app.teaches_class(class_id))
          or (student_id is not null and app.teaches_student(student_id))
        )
      )
    )
  );

create policy "작성자·관리자만 숙제 수정" on public.homeworks
  for update to authenticated
  using (
    app.is_admin()
    or (created_by = app.current_user_id() and app.current_user_role() = 'teacher')
  )
  -- 대상(class_id/student_id)을 담당 밖으로 재지정(retarget)하지 못하게
  -- insert와 동일한 담당 범위를 with check로 재검증한다.
  with check (
    app.is_admin()
    or (
      created_by = app.current_user_id()
      and app.current_user_role() = 'teacher'
      and (
        (class_id is not null and app.teaches_class(class_id))
        or (student_id is not null and app.teaches_student(student_id))
      )
    )
  );

create policy "작성자·관리자만 숙제 삭제" on public.homeworks
  for delete to authenticated
  using (
    app.is_admin()
    or (created_by = app.current_user_id() and app.current_user_role() = 'teacher')
  );

-- ── submissions ──
create policy "본인·학부모·담당 선생님·관리자만 제출물 조회" on public.submissions
  for select to authenticated
  using (
    app.is_admin()
    or app.is_own_student_record(student_id)
    or app.is_parent_of(student_id)
    or app.teaches_homework(homework_id)
  );

create policy "학생 본인만 제출" on public.submissions
  for insert to authenticated
  with check (
    app.is_own_student_record(student_id)
    and app.homework_is_for_me(homework_id)
    and status = 'submitted'
  );

create policy "학생 본인 재제출" on public.submissions
  for update to authenticated
  -- 검토 전(submitted)에는 수정, 다시 제출 요청(redo_requested) 시 재제출만 가능.
  -- 이미 확인 완료(confirmed)되거나 재제출(resubmitted)된 행은 학생이 되돌릴 수 없다.
  using (
    app.is_own_student_record(student_id)
    and status in ('submitted', 'redo_requested')
  )
  with check (
    app.is_own_student_record(student_id)
    and status in ('submitted', 'resubmitted')
  );

create policy "담당 선생님 확인 처리" on public.submissions
  for update to authenticated
  using (app.current_user_role() = 'teacher' and app.teaches_homework(homework_id))
  with check (
    app.current_user_role() = 'teacher'
    and app.teaches_homework(homework_id)
    and status in ('confirmed', 'redo_requested')
  );

create policy "관리자 제출물 수정" on public.submissions
  for update to authenticated
  using (app.is_admin())
  with check (app.is_admin());

-- 학생은 검토 전(submitted) 자기 제출물만 철회할 수 있다.
-- 확인 완료·재제출 이후에는 선생님 코멘트·이력이 남아야 하므로 관리자만 삭제 가능.
create policy "본인·관리자만 제출물 삭제" on public.submissions
  for delete to authenticated
  using (
    app.is_admin()
    or (app.is_own_student_record(student_id) and status = 'submitted')
  );

-- ── logs ──
-- 절대 규칙 3: '내부용(internal)'은 학부모에게 어떤 경로로도 보이지 않는다.
-- 학부모 분기에만 visibility = 'parent' 조건이 걸려 있고,
-- 학생은 어느 분기에도 해당하지 않으므로 일지를 전혀 볼 수 없다 (기획서 §4.2).
create policy "작성자·담당 선생님·관리자·(공개분만) 학부모 조회" on public.logs
  for select to authenticated
  using (
    app.is_admin()
    or author_id = app.current_user_id()
    or (
      app.current_user_role() = 'teacher'
      and (
        (class_id is not null and app.teaches_class(class_id))
        or (student_id is not null and app.teaches_student(student_id))
      )
    )
    or (
      visibility = 'parent'
      and (
        (class_id is not null and app.has_child_in(class_id))
        or (student_id is not null and app.is_parent_of(student_id))
      )
    )
  );

create policy "담당 반·담당 학생 일지만 작성" on public.logs
  for insert to authenticated
  with check (
    author_id = app.current_user_id()
    and (
      app.is_admin()
      or (
        app.current_user_role() = 'teacher'
        and (
          (type = 'class' and app.teaches_class(class_id))
          or (type = 'counseling' and app.teaches_student(student_id))
        )
      )
    )
  );

create policy "작성자·관리자만 일지 수정" on public.logs
  for update to authenticated
  using (app.is_admin() or author_id = app.current_user_id())
  with check (
    author_id = app.current_user_id()
    and (
      app.is_admin()
      or (
        app.current_user_role() = 'teacher'
        and (
          (type = 'class' and app.teaches_class(class_id))
          or (type = 'counseling' and app.teaches_student(student_id))
        )
      )
    )
  );

create policy "작성자·관리자만 일지 삭제" on public.logs
  for delete to authenticated
  using (app.is_admin() or author_id = app.current_user_id());

-- ── notices ──
create policy "대상자만 공지 조회" on public.notices
  for select to authenticated
  using (
    app.is_admin()
    or app.current_user_role() = 'teacher'
    -- 전체 공지라도 학원 소속(가입 완료) 사용자에게만 보인다.
    -- 미가입·역할 없는 인증 토큰은 current_user_id가 NULL이라 제외된다.
    or (audience = 'all' and app.current_user_id() is not null)
    or (audience = 'class' and (app.is_enrolled_in(class_id) or app.has_child_in(class_id)))
    or (audience = 'grade' and app.related_to_grade(grade))
  );

create policy "관리자 전체·선생님은 담당 반 공지만 작성" on public.notices
  for insert to authenticated
  with check (
    created_by = app.current_user_id()
    and (
      app.is_admin()
      or (
        app.current_user_role() = 'teacher'
        and audience = 'class'
        and app.teaches_class(class_id)
      )
    )
  );

create policy "작성자·관리자만 공지 수정" on public.notices
  for update to authenticated
  using (app.is_admin() or created_by = app.current_user_id())
  with check (
    app.is_admin()
    or (
      created_by = app.current_user_id()
      and audience = 'class'
      and app.teaches_class(class_id)
    )
  );

create policy "작성자·관리자만 공지 삭제" on public.notices
  for delete to authenticated
  using (app.is_admin() or created_by = app.current_user_id());

-- ── notifications ──
create policy "수신자 본인·관리자만 알림 조회" on public.notifications
  for select to authenticated
  using (app.is_admin() or recipient_id = app.current_user_id());

-- 알림 생성은 서버(service role, RLS 우회) 또는 관리자가 한다. (3단계에서 트리거 추가)
create policy "알림 생성은 관리자만" on public.notifications
  for insert to authenticated
  with check (app.is_admin());

create policy "수신자 본인만 읽음 처리" on public.notifications
  for update to authenticated
  using (recipient_id = app.current_user_id())
  with check (recipient_id = app.current_user_id());

create policy "수신자 본인·관리자만 알림 삭제" on public.notifications
  for delete to authenticated
  using (app.is_admin() or recipient_id = app.current_user_id());
