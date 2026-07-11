"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

// 숙제 등록 (반 단위). 마감일 기본값은 3일 뒤 22:00.
export function CreateHomework({
  authorId,
  classId,
}: {
  authorId: string;
  classId: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [due, setDue] = useState(defaultDue());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (title.trim().length < 1) {
      setError("숙제 제목을 입력해 주세요.");
      return;
    }
    if (!due) {
      setError("마감일을 입력해 주세요.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("homeworks").insert({
      class_id: classId,
      title: title.trim(),
      description: description.trim() || null,
      due_at: new Date(due).toISOString(),
      created_by: authorId,
    });
    setLoading(false);
    if (error) {
      setError("저장에 실패했습니다. 다시 시도해 주세요.");
      return;
    }
    setTitle("");
    setDescription("");
    setDue(defaultDue());
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <p className="font-semibold">숙제 등록</p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hw-title">제목</Label>
        <Input
          id="hw-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="예: 3단원 연습문제"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hw-desc">설명 (선택)</Label>
        <textarea
          id="hw-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="교재 45~48쪽, 짝수 번호만"
          className="w-full resize-none rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hw-due">마감일</Label>
        <Input
          id="hw-due"
          type="datetime-local"
          value={due}
          onChange={(e) => setDue(e.target.value)}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button onClick={submit} disabled={loading} className="self-end">
        {loading ? "등록 중…" : "숙제 등록"}
      </Button>
    </div>
  );
}

function defaultDue(): string {
  // 3일 뒤 22:00 (로컬)
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(22, 0, 0, 0);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
