"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// 공지를 열면 열람 기록을 남긴다 (중복은 무시).
export function MarkNoticeRead({
  noticeId,
  userId,
}: {
  noticeId: string;
  userId: string;
}) {
  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("notice_reads")
      .upsert(
        { notice_id: noticeId, user_id: userId },
        { onConflict: "notice_id,user_id", ignoreDuplicates: true },
      )
      .then(() => {});
  }, [noticeId, userId]);
  return null;
}
