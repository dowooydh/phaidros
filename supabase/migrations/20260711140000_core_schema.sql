-- ─────────────────────────────────────────────────────────────
-- 파이드로스 핵심 스키마 (기획서 §5 데이터 모델)
-- 2단계 결제 테이블(invoices, billing_keys, payments)은 만들지 않는다.
-- 모든 timestamptz는 UTC로 저장하고 표시 시 Asia/Seoul로 변환한다.
-- ─────────────────────────────────────────────────────────────

-- ── enum ──
create type public.user_role as enum ('student', 'parent', 'teacher', 'admin');
create type public.user_status as enum ('active', 'inactive');
create type public.student_status as enum ('enrolled', 'on_leave', 'withdrawn'); -- 재원/휴원/퇴원
create type public.enrollment_status as enum ('active', 'ended');
create type public.attendance_status as enum ('present', 'late', 'absent', 'early_leave', 'makeup'); -- 출석/지각/결석/조퇴/보강
-- 제출 상태 흐름: 미제출(행 없음) → submitted → confirmed 또는 redo_requested → resubmitted → confirmed
create type public.submission_status as enum ('submitted', 'confirmed', 'redo_requested', 'resubmitted');
create type public.log_type as enum ('class', 'counseling'); -- 수업일지(반) / 상담일지(학생)
create type public.log_visibility as enum ('parent', 'internal'); -- 학부모 공개 / 내부용
create type public.notice_audience as enum ('all', 'class', 'grade');
create type public.notification_type as enum ('attendance', 'homework', 'log', 'notice', 'system');

-- ── updated_at 자동 갱신 ──
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ── users: 도메인 사용자 ──
-- 관리자가 학생·학부모를 먼저 등록하고 나중에 초대코드로 가입(auth 계정 연결)하므로
-- auth.users와 분리된 자체 PK를 갖고, auth_user_id는 가입 완료 후 채워진다.
create table public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  role public.user_role not null,
  status public.user_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── user_contacts: 전화번호 등 민감 연락처 (users에서 분리) ──
-- 제품의 핵심 전제: 선생님 개인 번호가 학부모·학생에게 노출되지 않는다.
-- 행 단위 RLS로는 컬럼을 숨길 수 없으므로 별도 테이블로 분리해
-- 본인·관리자만 조회하게 한다. (users 행은 이름·역할만 담아 관계자에게 공개)
create table public.user_contacts (
  user_id uuid primary key references public.users (id) on delete cascade,
  phone text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── students: 학생 부가 정보 ──
create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  school text,
  grade smallint check (grade between 1 and 12), -- 초1=1 … 중1=7 … 고3=12
  status public.student_status not null default 'enrolled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── parent_student: 학부모-자녀 연결 (다대다: 형제·부모 모두 지원) ──
create table public.parent_student (
  parent_id uuid not null references public.users (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);

-- ── classes: 반 ──
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  teacher_id uuid not null references public.users (id),
  schedule text, -- 요일/시간 설명 (예: "월·수 18:00~20:00")
  capacity smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── enrollments: 반 등록 ──
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  enrolled_on date not null default current_date,
  status public.enrollment_status not null default 'active',
  unique (student_id, class_id)
);

-- ── sessions: 수업 1회 단위 ──
-- 날짜·시간은 학원 현장의 벽시계 기준(Asia/Seoul)이므로 date/time으로 저장한다.
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  session_date date not null,
  start_time time,
  end_time time,
  created_at timestamptz not null default now()
);

-- ── attendance: 출결 ──
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  status public.attendance_status not null,
  note text, -- 결석·지각 사유
  checked_at timestamptz not null default now(),
  checked_by uuid references public.users (id),
  unique (session_id, student_id)
);

-- ── homeworks: 숙제 (반 단위 또는 개별 학생) ──
create table public.homeworks (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes (id) on delete cascade,
  student_id uuid references public.students (id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  attachments jsonb not null default '[]'::jsonb, -- Storage 경로 목록 (5단계에서 사용)
  created_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((class_id is null) <> (student_id is null)) -- 반 또는 개별 중 하나만
);

-- ── submissions: 숙제 제출 (재제출은 같은 행을 갱신) ──
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homeworks (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  files jsonb not null default '[]'::jsonb, -- Storage 경로 목록
  status public.submission_status not null default 'submitted',
  teacher_comment text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (homework_id, student_id)
);

-- ── logs: 수업일지(반) · 상담일지(학생) ──
create table public.logs (
  id uuid primary key default gen_random_uuid(),
  type public.log_type not null,
  class_id uuid references public.classes (id) on delete cascade,
  student_id uuid references public.students (id) on delete cascade,
  body text not null,
  visibility public.log_visibility not null default 'internal',
  author_id uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (type = 'class' and class_id is not null and student_id is null)
    or (type = 'counseling' and student_id is not null and class_id is null)
  )
);

-- ── notices: 공지 ──
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience public.notice_audience not null,
  class_id uuid references public.classes (id) on delete cascade,
  grade smallint check (grade between 1 and 12),
  attachments jsonb not null default '[]'::jsonb,
  pinned boolean not null default false,
  event_date date, -- 캘린더에 표시할 학원 이벤트 날짜 (설명회·시험·휴원일)
  created_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (audience = 'all' and class_id is null and grade is null)
    or (audience = 'class' and class_id is not null and grade is null)
    or (audience = 'grade' and grade is not null and class_id is null)
  )
);

-- ── notifications: 인앱 알림함 ──
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.users (id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text,
  link text, -- 앱 내 이동 경로 (예: /calendar)
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── updated_at 트리거 ──
create trigger set_updated_at before update on public.users
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.user_contacts
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.students
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.classes
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.homeworks
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.submissions
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.logs
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.notices
  for each row execute function public.set_updated_at();

-- ── 역할 정합성 검증 트리거 ──
create or replace function public.check_parent_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.id = new.parent_id and u.role = 'parent'
  ) then
    raise exception 'parent_id는 학부모(parent) 역할이어야 합니다';
  end if;
  return new;
end;
$$;

create trigger check_parent_role before insert or update on public.parent_student
  for each row execute function public.check_parent_role();

create or replace function public.check_teacher_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.id = new.teacher_id and u.role = 'teacher'
  ) then
    raise exception 'teacher_id는 선생님(teacher) 역할이어야 합니다';
  end if;
  return new;
end;
$$;

create trigger check_teacher_role before insert or update on public.classes
  for each row execute function public.check_teacher_role();

create or replace function public.check_student_user_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.id = new.user_id and u.role = 'student'
  ) then
    raise exception 'students.user_id는 학생(student) 역할이어야 합니다';
  end if;
  return new;
end;
$$;

create trigger check_student_user_role before insert or update on public.students
  for each row execute function public.check_student_user_role();

-- ── 인덱스 (FK 조회·정책 평가·캘린더 조회용) ──
create index users_auth_user_id_idx on public.users (auth_user_id);
create index students_user_id_idx on public.students (user_id);
create index parent_student_student_id_idx on public.parent_student (student_id);
create index classes_teacher_id_idx on public.classes (teacher_id);
create index enrollments_class_id_idx on public.enrollments (class_id);
create index enrollments_student_id_idx on public.enrollments (student_id);
create index sessions_class_id_date_idx on public.sessions (class_id, session_date);
create index attendance_session_id_idx on public.attendance (session_id);
create index attendance_student_id_idx on public.attendance (student_id);
create index homeworks_class_id_idx on public.homeworks (class_id);
create index homeworks_student_id_idx on public.homeworks (student_id);
create index submissions_homework_id_idx on public.submissions (homework_id);
create index submissions_student_id_idx on public.submissions (student_id);
create index logs_class_id_idx on public.logs (class_id);
create index logs_student_id_idx on public.logs (student_id);
create index logs_author_id_idx on public.logs (author_id);
create index notices_class_id_idx on public.notices (class_id);
create index notices_grade_idx on public.notices (grade);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
