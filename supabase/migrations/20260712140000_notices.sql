-- ─────────────────────────────────────────────────────────────
-- 6단계: 공지 알림 + 열람 확인 (기획서 §3.4)
-- 대상(전체/반/학년)에게 알림, 공지별 열람률 집계.
-- ─────────────────────────────────────────────────────────────

-- 공지 열람 기록
create table public.notice_reads (
  notice_id uuid not null references public.notices (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create index notice_reads_notice_idx on public.notice_reads (notice_id);

-- 공지의 수신 대상(user id 집합). 알림과 열람률 분모에 동일하게 쓴다.
create or replace function app.notice_recipients(p_notice_id uuid)
returns setof uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.notices;
begin
  select * into v from public.notices where id = p_notice_id;
  if v.id is null then
    return;
  end if;

  if v.audience = 'all' then
    return query
      select s.user_id from public.students s where s.status = 'enrolled'
      union
      select ps.parent_id from public.parent_student ps;
  elsif v.audience = 'class' then
    return query
      select s.user_id
        from public.enrollments e join public.students s on s.id = e.student_id
        where e.class_id = v.class_id and e.status = 'active'
      union
      select ps.parent_id
        from public.enrollments e join public.parent_student ps on ps.student_id = e.student_id
        where e.class_id = v.class_id and e.status = 'active';
  elsif v.audience = 'grade' then
    return query
      select s.user_id from public.students s where s.grade = v.grade and s.status = 'enrolled'
      union
      select ps.parent_id
        from public.students s join public.parent_student ps on ps.student_id = s.id
        where s.grade = v.grade and s.status = 'enrolled';
  end if;
end;
$$;

grant execute on function app.notice_recipients(uuid) to authenticated;

-- 새 공지 → 대상자 알림
create or replace function public.notify_notice()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (recipient_id, type, title, body, link)
    select distinct r, 'notice'::public.notification_type, '새 공지', new.title, '/notices/' || new.id
    from app.notice_recipients(new.id) r;
  return new;
end;
$$;

create trigger notify_notice
  after insert on public.notices
  for each row execute function public.notify_notice();

-- ── notice_reads RLS ──
alter table public.notice_reads enable row level security;
revoke all on public.notice_reads from anon;
grant select, insert, delete on public.notice_reads to authenticated;
grant all on public.notice_reads to service_role;

-- 본인 열람 기록 남기기 (볼 수 있는 공지만)
create policy "본인 열람 기록 생성" on public.notice_reads
  for insert to authenticated
  with check (
    user_id = app.current_user_id()
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

-- 조회: 본인 것 + 관리자·선생님은 열람률 집계를 위해 전체
create policy "본인·스태프 열람 기록 조회" on public.notice_reads
  for select to authenticated
  using (
    user_id = app.current_user_id()
    or app.is_admin()
    or app.current_user_role() = 'teacher'
  );

-- 공지별 열람률 (스태프 전용)
create or replace function public.notice_read_stats(p_notice_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_read integer;
begin
  if not (app.is_admin() or app.current_user_role() = 'teacher') then
    raise exception '열람률은 선생님·관리자만 볼 수 있습니다' using errcode = '42501';
  end if;
  select count(*) into v_total from app.notice_recipients(p_notice_id);
  select count(*) into v_read
    from public.notice_reads nr
    where nr.notice_id = p_notice_id
      and nr.user_id in (select app.notice_recipients(p_notice_id));
  return jsonb_build_object('read', v_read, 'total', v_total);
end;
$$;

revoke execute on function public.notice_read_stats(uuid) from anon, public;
grant execute on function public.notice_read_stats(uuid) to authenticated;
