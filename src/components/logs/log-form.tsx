"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// 수업일지(class) / 상담일지(counseling) 작성.
// 상담일지는 공개 범위(학부모 공개/내부용)를 선택한다 (기획서 §3.3).
export function LogForm({
  authorId,
  type,
  classId,
  studentId,
}: {
  authorId: string;
  type: "class" | "counseling";
  classId?: string;
  studentId?: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"parent" | "internal">(
    type === "class" ? "parent" : "internal",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (body.trim().length < 1) {
      setError("내용을 입력해 주세요.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("logs").insert({
      type,
      class_id: type === "class" ? classId : null,
      student_id: type === "counseling" ? studentId : null,
      body: body.trim(),
      visibility: type === "class" ? "parent" : visibility,
      author_id: authorId,
    });
    setLoading(false);
    if (error) {
      setError("저장에 실패했습니다. 다시 시도해 주세요.");
      return;
    }
    setBody("");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <p className="font-semibold">
        {type === "class" ? "수업일지 작성" : "상담일지 작성"}
      </p>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={5}
        placeholder={
          type === "class"
            ? "오늘 진도, 수업 내용, 과제 안내, 반 특이사항…"
            : "상담 내용, 학습 태도, 성취도 코멘트…"
        }
        className="w-full resize-none rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring"
      />

      {type === "counseling" && (
        <div>
          <p className="mb-1.5 text-sm text-muted-foreground">공개 범위</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { v: "parent", label: "학부모 공개", desc: "학부모에게 보여요" },
                { v: "internal", label: "내부용", desc: "선생님만 봐요" },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => setVisibility(o.v)}
                className={cn(
                  "flex flex-col items-start gap-0.5 rounded-lg border p-3 text-left",
                  visibility === o.v
                    ? "border-primary bg-accent"
                    : "border-input",
                )}
              >
                <span className="text-sm font-semibold">{o.label}</span>
                <span className="text-xs text-muted-foreground">{o.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button onClick={submit} disabled={loading} className="self-end">
        {loading ? "저장 중…" : "저장"}
      </Button>
    </div>
  );
}
