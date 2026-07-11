-- ─────────────────────────────────────────────────────────────
-- 4단계: 일지 알림 (기획서 §3.3)
-- 수업일지(반) → 해당 반 학생의 모든 학부모에게 알림.
-- 상담일지(학생) → '학부모 공개'일 때만 해당 학부모에게 알림. '내부용'은 알림 없음.
-- 절대 규칙 3(내부용 차단)은 logs SELECT 정책이 이미 강제하며(005 테스트),
-- 여기서는 알림도 내부용에는 절대 나가지 않도록 한다.
-- ─────────────────────────────────────────────────────────────

create or replace function public.notify_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class_name text;
  v_student_name text;
begin
  if new.type = 'class' then
    -- 수업일지: 해당 반 재원 학생의 학부모 전원 (신규 등록 시)
    if tg_op <> 'INSERT' then
      return new;
    end if;
    select name into v_class_name from public.classes where id = new.class_id;
    insert into public.notifications (recipient_id, type, title, body, link)
      select distinct ps.parent_id, 'log'::public.notification_type, '수업일지',
             coalesce(v_class_name, '반') || ' 수업일지가 올라왔습니다.', '/children'
      from public.enrollments e
      join public.parent_student ps on ps.student_id = e.student_id
      where e.class_id = new.class_id and e.status = 'active';

  elsif new.type = 'counseling' then
    -- 상담일지: '학부모 공개'로 새로 보이게 될 때만 알림
    -- (신규 insert가 parent거나, internal→parent로 바뀐 경우)
    if new.visibility <> 'parent' then
      return new;
    end if;
    if tg_op = 'UPDATE' and old.visibility = 'parent' then
      return new; -- 이미 공개였던 것의 수정은 재알림하지 않음
    end if;
    select u.name into v_student_name
      from public.students s join public.users u on u.id = s.user_id
      where s.id = new.student_id;
    insert into public.notifications (recipient_id, type, title, body, link)
      select ps.parent_id, 'log'::public.notification_type, '상담일지',
             coalesce(v_student_name, '자녀') || ' 상담일지가 올라왔습니다.', '/children'
      from public.parent_student ps
      where ps.student_id = new.student_id;
  end if;

  return new;
end;
$$;

create trigger notify_log
  after insert or update of visibility on public.logs
  for each row execute function public.notify_log();
