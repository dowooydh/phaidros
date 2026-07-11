import type { Database } from "@/lib/supabase/database.types";

export type SubmissionStatus =
  Database["public"]["Enums"]["submission_status"];

// 상태 정의 (기획서 §3.1): 미제출(행 없음) → 제출됨 → 확인 완료 / 다시 제출 요청 → 재제출 → 확인 완료
export const SUBMISSION_META: Record<
  SubmissionStatus | "none",
  { label: string; badge: string }
> = {
  none: { label: "미제출", badge: "bg-muted text-muted-foreground" },
  submitted: { label: "제출됨", badge: "bg-blue-100 text-blue-700" },
  resubmitted: { label: "재제출", badge: "bg-blue-100 text-blue-700" },
  redo_requested: { label: "다시 제출", badge: "bg-amber-100 text-amber-700" },
  confirmed: { label: "확인 완료", badge: "bg-emerald-100 text-emerald-700" },
};

export function submissionLabel(status: SubmissionStatus | null | undefined) {
  return SUBMISSION_META[status ?? "none"];
}

// 마감 표시용
export function dueLabel(dueIso: string): { text: string; urgent: boolean } {
  const due = new Date(dueIso).getTime();
  const now = Date.now();
  const dayMs = 86400000;
  const diff = due - now;
  const dateText = new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Seoul",
  }).format(new Date(dueIso));
  if (diff < 0) return { text: `${dateText} 마감`, urgent: false };
  if (diff < dayMs) return { text: `${dateText} 마감 (오늘)`, urgent: true };
  const days = Math.ceil(diff / dayMs);
  return { text: `${dateText} 마감 (${days}일 남음)`, urgent: days <= 2 };
}
