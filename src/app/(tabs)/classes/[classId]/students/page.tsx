import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "학생" };

// 반 명단 → 학생별 상세(상담일지·이력)로 이동.
export default async function ClassStudentsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  await requireRole("teacher", "admin");
  const { classId } = await params;
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select("students!inner(id, school, grade, users!students_user_id_fkey(name))")
    .eq("class_id", classId)
    .eq("status", "active");

  const students = (enrollments ?? [])
    .map((e) => {
      const s = Array.isArray(e.students) ? e.students[0] : e.students;
      const u = Array.isArray(s?.users) ? s?.users[0] : s?.users;
      return {
        id: s?.id ?? "",
        name: u?.name ?? "학생",
        school: s?.school ?? null,
      };
    })
    .filter((s) => s.id)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));

  if (!students.length) {
    return (
      <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
        재원 중인 학생이 없습니다.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {students.map((s) => (
        <li key={s.id}>
          <Link
            href={`/classes/${classId}/students/${s.id}`}
            className="flex items-center gap-3 rounded-xl border bg-card px-4 py-4 active:bg-accent"
          >
            <div className="flex size-10 items-center justify-center rounded-full bg-accent font-semibold text-primary">
              {s.name.slice(0, 1)}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{s.name}</p>
              {s.school && (
                <p className="text-sm text-muted-foreground">{s.school}</p>
              )}
            </div>
            <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
