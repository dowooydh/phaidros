import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueLabel, type SubmissionStatus } from "@/lib/homework";
import {
  SubmissionReview,
  type ReviewRow,
} from "@/components/homework/submission-review";
import { RemindButton } from "@/components/homework/remind-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "제출 현황" };

export default async function HomeworkDetailPage({
  params,
}: {
  params: Promise<{ classId: string; homeworkId: string }>;
}) {
  await requireRole("teacher", "admin");
  const { classId, homeworkId } = await params;
  const supabase = await createClient();

  const { data: homework } = await supabase
    .from("homeworks")
    .select("id, title, description, due_at")
    .eq("id", homeworkId)
    .maybeSingle();
  if (!homework) notFound();

  const [{ data: enrollments }, { data: submissions }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("students!inner(id, users!students_user_id_fkey(name))")
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase
      .from("submissions")
      .select("id, student_id, status, teacher_comment, files")
      .eq("homework_id", homeworkId),
  ]);

  const subByStudent = new Map(
    (submissions ?? []).map((s) => [s.student_id, s]),
  );

  // 제출 파일 서명 URL 생성 (비공개 버킷)
  const rows: ReviewRow[] = [];
  for (const e of enrollments ?? []) {
    const student = Array.isArray(e.students) ? e.students[0] : e.students;
    const user = Array.isArray(student?.users)
      ? student?.users[0]
      : student?.users;
    const sid = student?.id ?? "";
    if (!sid) continue;
    const sub = subByStudent.get(sid);
    let fileUrls: string[] = [];
    const files = (sub?.files as string[] | undefined) ?? [];
    if (files.length) {
      const { data: signed } = await supabase.storage
        .from("homework")
        .createSignedUrls(files, 3600);
      fileUrls = (signed ?? [])
        .map((s) => s.signedUrl)
        .filter((u): u is string => Boolean(u));
    }
    rows.push({
      studentId: sid,
      name: user?.name ?? "학생",
      submissionId: sub?.id ?? null,
      status: (sub?.status as SubmissionStatus | undefined) ?? null,
      comment: sub?.teacher_comment ?? null,
      fileUrls,
    });
  }
  rows.sort((a, b) => a.name.localeCompare(b.name, "ko"));

  const due = dueLabel(homework.due_at);
  const submittedCount = rows.filter((r) => r.submissionId).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Link
          href={`/classes/${classId}/homework`}
          aria-label="숙제 목록으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <div className="flex-1">
          <p className="text-lg font-bold">{homework.title}</p>
          <p
            className={cn(
              "text-sm",
              due.urgent ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {due.text}
          </p>
        </div>
      </div>

      {homework.description && (
        <p className="whitespace-pre-wrap rounded-xl border bg-card p-4 text-[15px] text-muted-foreground">
          {homework.description}
        </p>
      )}

      <div className="flex items-center justify-between px-1">
        <p className="text-sm font-medium text-muted-foreground">
          제출 {submittedCount} / {rows.length}명
        </p>
        <RemindButton homeworkId={homeworkId} />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
          재원 중인 학생이 없습니다.
        </p>
      ) : (
        <SubmissionReview initial={rows} />
      )}
    </div>
  );
}
