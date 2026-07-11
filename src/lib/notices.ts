import type { Database } from "@/lib/supabase/database.types";

export type NoticeAudience = Database["public"]["Enums"]["notice_audience"];

export const GRADE_LABEL: Record<number, string> = {
  1: "초1", 2: "초2", 3: "초3", 4: "초4", 5: "초5", 6: "초6",
  7: "중1", 8: "중2", 9: "중3", 10: "고1", 11: "고2", 12: "고3",
};

// 공지 대상 라벨 (목록·상세에서 배지로 표시)
export function audienceLabel(
  audience: NoticeAudience,
  opts: { className?: string; grade?: number | null },
): string {
  if (audience === "all") return "전체";
  if (audience === "grade")
    return opts.grade ? `${GRADE_LABEL[opts.grade]} 대상` : "학년 대상";
  return opts.className ? `${opts.className}` : "반 공지";
}
