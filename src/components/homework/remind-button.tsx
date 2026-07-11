"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

// 미제출자에게 리마인드 알림 발송 (기획서 §3.1).
export function RemindButton({ homeworkId }: { homeworkId: string }) {
  const supabase = createClient();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [sent, setSent] = useState(0);

  async function remind() {
    setState("loading");
    const { data, error } = await supabase.rpc("remind_homework", {
      p_homework_id: homeworkId,
    });
    if (error) {
      setState("idle");
      return;
    }
    setSent((data as number) ?? 0);
    setState("done");
    setTimeout(() => setState("idle"), 2500);
  }

  return (
    <Button
      onClick={remind}
      disabled={state !== "idle"}
      variant="outline"
      size="sm"
      className="gap-1.5"
    >
      <BellRing className="size-4" />
      {state === "loading"
        ? "발송 중…"
        : state === "done"
          ? sent > 0
            ? `${sent}명에게 발송됨`
            : "미제출자 없음"
          : "미제출자 리마인드"}
    </Button>
  );
}
