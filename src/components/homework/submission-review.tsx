"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { submissionLabel, type SubmissionStatus } from "@/lib/homework";
import { cn } from "@/lib/utils";

export type ReviewRow = {
  studentId: string;
  name: string;
  submissionId: string | null;
  status: SubmissionStatus | null;
  comment: string | null;
  fileUrls: string[];
};

// 반별 제출 현황 그리드 + 확인/다시제출 처리 (기획서 §3.1 선생님 흐름).
export function SubmissionReview({ initial }: { initial: ReviewRow[] }) {
  return (
    <div className="flex flex-col gap-3">
      {initial.map((row) => (
        <StudentCard key={row.studentId} row={row} />
      ))}
    </div>
  );
}

function StudentCard({ row }: { row: ReviewRow }) {
  const router = useRouter();
  const supabase = createClient();
  const [comment, setComment] = useState(row.comment ?? "");
  const [loading, setLoading] = useState<null | "confirm" | "redo">(null);
  const [error, setError] = useState<string | null>(null);

  const meta = submissionLabel(row.status);
  const submitted = row.submissionId !== null;

  async function act(next: "confirmed" | "redo_requested") {
    if (!row.submissionId) return;
    setError(null);
    setLoading(next === "confirmed" ? "confirm" : "redo");
    const { error } = await supabase
      .from("submissions")
      .update({ status: next, teacher_comment: comment.trim() || null })
      .eq("id", row.submissionId);
    setLoading(null);
    if (error) {
      setError("처리에 실패했습니다.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold">{row.name}</p>
        <Badge className={cn("border-0", meta.badge)}>{meta.label}</Badge>
      </div>

      {!submitted ? (
        <p className="text-sm text-muted-foreground">아직 제출하지 않았습니다.</p>
      ) : (
        <>
          {row.fileUrls.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {row.fileUrls.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="relative size-24 shrink-0 overflow-hidden rounded-lg border"
                >
                  <Image
                    src={url}
                    alt={`제출 사진 ${i + 1}`}
                    fill
                    sizes="96px"
                    className="object-cover"
                    unoptimized
                  />
                </a>
              ))}
            </div>
          )}
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            placeholder="피드백 코멘트 (선택)"
            className="w-full resize-none rounded-lg border border-input bg-background p-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button
              onClick={() => act("confirmed")}
              disabled={loading !== null}
              className="flex-1"
            >
              {loading === "confirm" ? "처리 중…" : "확인 완료"}
            </Button>
            <Button
              onClick={() => act("redo_requested")}
              disabled={loading !== null}
              variant="outline"
              className="flex-1"
            >
              {loading === "redo" ? "처리 중…" : "다시 제출"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
