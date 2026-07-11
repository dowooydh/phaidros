import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueLabel, submissionLabel, type SubmissionStatus } from "@/lib/homework";
import { Badge } from "@/components/ui/badge";
import { SubmitHomework } from "@/components/homework/submit-homework";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "숙제 상세" };

export default async function HomeworkDetailPage({
  params,
}: {
  params: Promise<{ homeworkId: string }>;
}) {
  const profile = await requireProfile();
  const { homeworkId } = await params;
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select("id")
    .eq("user_id", profile.id)
    .maybeSingle();
  if (!student) notFound();

  const { data: homework } = await supabase
    .from("homeworks")
    .select("id, title, description, due_at")
    .eq("id", homeworkId)
    .maybeSingle();
  if (!homework) notFound();

  const { data: submission } = await supabase
    .from("submissions")
    .select("id, status, teacher_comment, files")
    .eq("homework_id", homeworkId)
    .eq("student_id", student.id)
    .maybeSingle();

  const status = (submission?.status as SubmissionStatus | undefined) ?? null;
  const meta = submissionLabel(status);
  const due = dueLabel(homework.due_at);
  const files = (submission?.files as string[] | undefined) ?? [];

  // 제출한 사진 서명 URL
  let fileUrls: string[] = [];
  if (files.length) {
    const { data: signed } = await supabase.storage
      .from("homework")
      .createSignedUrls(files, 3600);
    fileUrls = (signed ?? [])
      .map((s) => s.signedUrl)
      .filter((u): u is string => Boolean(u));
  }

  // 확인 완료·재제출 완료 상태면 제출 UI를 잠근다 (선생님 처리 대기).
  const canSubmit = status === null || status === "redo_requested" || status === "submitted";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 pt-1">
        <Link
          href="/homework"
          aria-label="숙제 목록으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-6" />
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
        <Badge className={cn("border-0", meta.badge)}>{meta.label}</Badge>
      </div>

      {homework.description && (
        <p className="whitespace-pre-wrap rounded-xl border bg-card p-4 text-[15px] text-muted-foreground">
          {homework.description}
        </p>
      )}

      {submission?.teacher_comment && (
        <div className="rounded-xl border border-primary/30 bg-accent/40 p-4">
          <p className="mb-1 text-sm font-semibold text-primary">선생님 코멘트</p>
          <p className="whitespace-pre-wrap text-[15px]">
            {submission.teacher_comment}
          </p>
        </div>
      )}

      {fileUrls.length > 0 && (
        <div>
          <p className="mb-2 px-1 text-sm font-semibold text-muted-foreground">
            제출한 사진
          </p>
          <div className="flex flex-wrap gap-2">
            {fileUrls.map((url, i) => (
              <a
                key={i}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="relative size-28 overflow-hidden rounded-lg border"
              >
                <Image
                  src={url}
                  alt={`제출 사진 ${i + 1}`}
                  fill
                  sizes="112px"
                  className="object-cover"
                  unoptimized
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {canSubmit ? (
        <SubmitHomework
          homeworkId={homeworkId}
          studentId={student.id}
          currentStatus={status}
          previousFiles={status === "redo_requested" ? files : []}
        />
      ) : (
        <p className="rounded-xl border bg-card p-4 text-center text-sm text-muted-foreground">
          {status === "confirmed"
            ? "확인 완료된 숙제입니다."
            : "제출이 접수되었습니다. 선생님 확인을 기다려 주세요."}
        </p>
      )}
    </div>
  );
}
