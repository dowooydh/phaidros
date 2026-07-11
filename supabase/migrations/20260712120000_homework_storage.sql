-- ─────────────────────────────────────────────────────────────
-- 5단계: 숙제 제출 파일 저장소 (기획서 §3.1, §7)
-- 비공개 버킷 + 서명 URL로만 접근. 경로 규칙:
--   submissions/{homework_id}/{student_id}/{uuid}.jpg
-- 접근 제어는 storage.objects RLS로, homeworks/submissions와 동일한 관계 규칙을 적용.
-- ─────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'homework', 'homework', false,
  10485760,  -- 10MB (브라우저단 압축 후 업로드하므로 넉넉)
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

-- 경로에서 homework_id / student_id 추출 (submissions/{hw}/{stu}/...)
create or replace function app.storage_homework_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return ((storage.foldername(object_name))[2])::uuid;
exception when others then
  return null;
end;
$$;

create or replace function app.storage_student_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return ((storage.foldername(object_name))[3])::uuid;
exception when others then
  return null;
end;
$$;

grant execute on function app.storage_homework_id(text) to authenticated;
grant execute on function app.storage_student_id(text) to authenticated;

-- ── storage.objects RLS ──
-- 업로드: 학생 본인이 자기 폴더에, 자기에게 주어진 숙제에 한해
create policy "학생 본인만 제출 파일 업로드" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'homework'
    and (storage.foldername(name))[1] = 'submissions'
    and app.is_own_student_record(app.storage_student_id(name))
    and app.homework_is_for_me(app.storage_homework_id(name))
  );

-- 조회(서명 URL 발급 포함): 학생 본인·학부모·담당 선생님·관리자
create policy "관련자만 제출 파일 조회" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'homework'
    and (storage.foldername(name))[1] = 'submissions'
    and (
      app.is_admin()
      or app.is_own_student_record(app.storage_student_id(name))
      or app.is_parent_of(app.storage_student_id(name))
      or app.teaches_homework(app.storage_homework_id(name))
    )
  );

-- 삭제: 학생 본인·관리자 (재제출 시 이전 파일 정리)
create policy "학생 본인·관리자만 제출 파일 삭제" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'homework'
    and (storage.foldername(name))[1] = 'submissions'
    and (
      app.is_admin()
      or app.is_own_student_record(app.storage_student_id(name))
    )
  );
