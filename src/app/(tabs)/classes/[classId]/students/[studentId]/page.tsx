import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Lock } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { Badge } from "@/components/ui/badge";
import { LogForm } from "@/components/logs/log-form";

export const metadata: Metadata = { title: "학생 상세" };

// 학생 상세 — 상담일지 작성(공개범위 선택) + 학생 히스토리(시간순).
export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ classId: string; studentId: string }>;
}) {
  const profile = await requireRole("teacher", "admin");
  const { classId, studentId } = await params;
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select("id, school, grade, users!students_user_id_fkey(name)")
    .eq("id", studentId)
    .maybeSingle();
  if (!student) notFound();
  const user = Array.isArray(student.users) ? student.users[0] : student.users;

  const { data: logs } = await supabase
    .from("logs")
    .select("id, body, visibility, created_at, users!logs_author_id_fkey(name)")
    .eq("type", "counseling")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Link
          href={`/classes/${classId}/students`}
          aria-label="명단으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div>
          <p className="text-lg font-bold">{user?.name}</p>
          {student.school && (
            <p className="text-sm text-muted-foreground">{student.school}</p>
          )}
        </div>
      </div>

      <LogForm authorId={profile.id} type="counseling" studentId={studentId} />

      <div className="flex flex-col gap-3">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">
          상담 히스토리
        </h2>
        {!logs?.length ? (
          <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
            아직 작성한 상담일지가 없습니다.
          </p>
        ) : (
          logs.map((l) => {
            const author = Array.isArray(l.users) ? l.users[0] : l.users;
            const internal = l.visibility === "internal";
            return (
              <article
                key={l.id}
                className="flex flex-col gap-2 rounded-xl border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  {internal ? (
                    <Badge variant="secondary" className="gap-1">
                      <Lock className="size-3" />
                      내부용
                    </Badge>
                  ) : (
                    <Badge>학부모 공개</Badge>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                  {l.body}
                </p>
                <p className="text-xs text-muted-foreground">
                  {author?.name} · {timeAgo(l.created_at)}
                </p>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
