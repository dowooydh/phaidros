import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayInSeoul, type AttendanceStatus } from "@/lib/attendance";
import {
  RosterCheck,
  type RosterStudent,
} from "@/components/attendance/roster-check";

export const metadata: Metadata = { title: "출결 체크" };

export default async function ClassAttendancePage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const profile = await requireRole("teacher", "admin");
  const { classId } = await params;
  const supabase = await createClient();

  const date = todayInSeoul();

  // 오늘 수업(session) 확보 → 출결 화면의 기준
  const { data: sessionId, error: sessionError } = await supabase.rpc(
    "ensure_session",
    { p_class_id: classId, p_date: date },
  );
  if (sessionError || !sessionId) notFound();

  const [{ data: enrollments }, { data: attendance }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("students!inner(id, users!students_user_id_fkey(name))")
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase
      .from("attendance")
      .select("student_id, status")
      .eq("session_id", sessionId),
  ]);

  const statusByStudent = new Map<string, AttendanceStatus>(
    (attendance ?? []).map((a) => [a.student_id, a.status]),
  );

  const roster: RosterStudent[] = (enrollments ?? [])
    .map((e) => {
      const student = Array.isArray(e.students) ? e.students[0] : e.students;
      const user = Array.isArray(student?.users)
        ? student?.users[0]
        : student?.users;
      return {
        studentId: student?.id ?? "",
        name: user?.name ?? "학생",
        status: statusByStudent.get(student?.id ?? "") ?? null,
      };
    })
    .filter((r) => r.studentId)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));

  const prettyDate = new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
    timeZone: "Asia/Seoul",
  }).format(new Date(`${date}T00:00:00+09:00`));

  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-sm font-medium text-muted-foreground">
        {prettyDate} 출결
      </p>
      {roster.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
          이 반에 재원 중인 학생이 없습니다.
        </p>
      ) : (
        <RosterCheck
          sessionId={sessionId}
          teacherId={profile.id}
          initial={roster}
        />
      )}
    </div>
  );
}
