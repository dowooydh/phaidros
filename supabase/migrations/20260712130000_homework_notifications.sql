-- ─────────────────────────────────────────────────────────────
-- 5단계: 숙제 알림 (기획서 §3.1, §3.6)
-- 새 숙제 등록·확인/다시제출 처리 시 학생과 학부모에게 인앱 알림.
-- 미제출자 리마인드는 선생님이 보낼 수 있다.
-- ─────────────────────────────────────────────────────────────

-- 학생 본인 + 그 학부모들의 user id 집합
create or replace function app.student_and_parents(p_student_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id from public.students s where s.id = p_student_id
  union
  select ps.parent_id from public.parent_student ps where ps.student_id = p_student_id;
$$;

-- 숙제 대상 학생들 (반 숙제=재원 학생 전원, 개별 숙제=해당 학생)
create or replace function app.homework_students(p_homework_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select e.student_id
    from public.homeworks h
    join public.enrollments e on e.class_id = h.class_id and e.status = 'active'
    where h.id = p_homework_id and h.class_id is not null
  union
  select h.student_id
    from public.homeworks h
    where h.id = p_homework_id and h.student_id is not null;
$$;

grant execute on function app.student_and_parents(uuid) to authenticated;
grant execute on function app.homework_students(uuid) to authenticated;

-- ── 새 숙제 등록 → 학생·학부모 알림 ──
create or replace function public.notify_homework()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (recipient_id, type, title, body, link)
    select distinct r, 'homework'::public.notification_type, '새 숙제',
           new.title || ' 숙제가 등록되었습니다.', '/homework'
    from app.homework_students(new.id) hs
    cross join lateral app.student_and_parents(hs) r;
  return new;
end;
$$;

create trigger notify_homework
  after insert on public.homeworks
  for each row execute function public.notify_homework();

-- ── 확인/다시제출 처리 → 제출 학생·학부모 알림 ──
create or replace function public.notify_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_body text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'confirmed' then
    v_title := '숙제 확인 완료';
    v_body := '제출한 숙제가 확인되었습니다.';
  elsif new.status = 'redo_requested' then
    v_title := '숙제 다시 제출 요청';
    v_body := '선생님이 다시 제출을 요청했습니다.';
  else
    return new;
  end if;

  insert into public.notifications (recipient_id, type, title, body, link)
    select r, 'homework'::public.notification_type, v_title, v_body, '/homework'
    from app.student_and_parents(new.student_id) r;
  return new;
end;
$$;

create trigger notify_submission
  after update of status on public.submissions
  for each row execute function public.notify_submission();

-- ── 미제출자 리마인드 (선생님·관리자) ──
create or replace function public.remind_homework(p_homework_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_count integer;
begin
  if not (app.is_admin() or app.teaches_homework(p_homework_id)) then
    raise exception '담당 숙제만 리마인드할 수 있습니다' using errcode = '42501';
  end if;
  select title into v_title from public.homeworks where id = p_homework_id;

  with missing as (
    select hs as student_id
    from app.homework_students(p_homework_id) hs
    where not exists (
      select 1 from public.submissions s
      where s.homework_id = p_homework_id and s.student_id = hs
    )
  ),
  recips as (
    select distinct r from missing
    cross join lateral app.student_and_parents(missing.student_id) r
  ),
  ins as (
    insert into public.notifications (recipient_id, type, title, body, link)
      select r, 'homework'::public.notification_type, '숙제 미제출 안내',
             coalesce(v_title, '숙제') || ' 제출이 아직 확인되지 않았습니다.', '/homework'
      from recips
      returning 1
  )
  select count(*) into v_count from ins;
  return v_count;
end;
$$;

revoke execute on function public.remind_homework(uuid) from anon, public;
grant execute on function public.remind_homework(uuid) to authenticated;
