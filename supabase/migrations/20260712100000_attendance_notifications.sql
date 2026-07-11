-- ─────────────────────────────────────────────────────────────
-- 3단계: 출결 알림 (기획서 §3.2)
-- 출결 체크 즉시 학부모에게 인앱 알림을 생성한다.
-- 트리거로 처리해 어떤 경로(앱/직접 SQL)로 체크하든 알림이 보장된다.
-- ─────────────────────────────────────────────────────────────

-- 반별 하루 1개 수업(session)을 기본으로 두어, 출결 체크 진입 시 멱등하게 확보한다.
alter table public.sessions
  add constraint sessions_class_date_key unique (class_id, session_date);

-- 출결 상태 → 학부모 알림 문구
create or replace function public.attendance_notice_text(
  p_status public.attendance_status,
  p_name text,
  p_time text
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_status
    when 'present'     then p_name || '님이 ' || p_time || '에 등원했습니다.'
    when 'late'        then p_name || '님이 ' || p_time || '에 지각 등원했습니다.'
    when 'absent'      then p_name || '님이 오늘 결석했습니다.'
    when 'early_leave' then p_name || '님이 ' || p_time || '에 조퇴했습니다.'
    when 'makeup'      then p_name || '님이 ' || p_time || '에 보강 출석했습니다.'
  end;
$$;

create or replace function public.notify_attendance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_time text;
  v_body text;
begin
  -- 상태가 실제로 바뀐 경우에만 알림 (같은 값 재저장은 무시)
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  select u.name into v_name
    from public.students s
    join public.users u on u.id = s.user_id
    where s.id = new.student_id;

  v_time := to_char(new.checked_at at time zone 'Asia/Seoul', 'HH24:MI');
  v_body := public.attendance_notice_text(new.status, coalesce(v_name, '학생'), v_time);

  insert into public.notifications (recipient_id, type, title, body, link)
    select ps.parent_id, 'attendance', '출결 알림', v_body, '/calendar'
    from public.parent_student ps
    where ps.student_id = new.student_id;

  return new;
end;
$$;

create trigger notify_attendance
  after insert or update of status on public.attendance
  for each row execute function public.notify_attendance();

-- ─────────────────────────────────────────────────────────────
-- 반의 특정 날짜 수업(session)을 확보(없으면 생성)하고 id를 돌려준다.
-- 담당 선생님·관리자만 호출 가능. 출결 화면 진입 시 사용.
-- ─────────────────────────────────────────────────────────────
create or replace function public.ensure_session(p_class_id uuid, p_date date)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (app.is_admin() or app.teaches_class(p_class_id)) then
    raise exception '담당 반의 수업만 열 수 있습니다' using errcode = '42501';
  end if;

  select id into v_id from public.sessions
    where class_id = p_class_id and session_date = p_date;
  if v_id is not null then
    return v_id;
  end if;

  insert into public.sessions (class_id, session_date)
    values (p_class_id, p_date)
    on conflict (class_id, session_date) do update set session_date = excluded.session_date
    returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.ensure_session(uuid, date) from anon, public;
grant execute on function public.ensure_session(uuid, date) to authenticated;
