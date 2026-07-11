"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { GRADE_LABEL, type NoticeAudience } from "@/lib/notices";
import { cn } from "@/lib/utils";

type ClassOption = { id: string; name: string };

// 공지 작성. 관리자는 전체/반/학년, 선생님은 담당 반만.
export function ComposeNotice({
  authorId,
  isAdmin,
  classes,
  returnTo = "/notices",
}: {
  authorId: string;
  isAdmin: boolean;
  classes: ClassOption[];
  returnTo?: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<NoticeAudience>(
    isAdmin ? "all" : "class",
  );
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [grade, setGrade] = useState(7);
  const [pinned, setPinned] = useState(false);
  const [eventDate, setEventDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (title.trim().length < 1 || body.trim().length < 1) {
      setError("제목과 내용을 입력해 주세요.");
      return;
    }
    if (audience === "class" && !classId) {
      setError("반을 선택해 주세요.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("notices").insert({
      title: title.trim(),
      body: body.trim(),
      audience,
      class_id: audience === "class" ? classId : null,
      grade: audience === "grade" ? grade : null,
      pinned,
      event_date: eventDate || null,
      created_by: authorId,
    });
    setLoading(false);
    if (error) {
      setError("저장에 실패했습니다. 다시 시도해 주세요.");
      return;
    }
    router.push(returnTo);
    router.refresh();
  }

  const audienceOptions: { v: NoticeAudience; label: string }[] = isAdmin
    ? [
        { v: "all", label: "전체" },
        { v: "class", label: "특정 반" },
        { v: "grade", label: "특정 학년" },
      ]
    : [{ v: "class", label: "담당 반" }];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="n-title">제목</Label>
        <Input
          id="n-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="공지 제목"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="n-body">내용</Label>
        <textarea
          id="n-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          placeholder="공지 내용을 입력하세요."
          className="w-full resize-none rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>대상</Label>
        <div className="flex flex-wrap gap-2">
          {audienceOptions.map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setAudience(o.v)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium",
                audience === o.v
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input text-muted-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {audience === "class" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="n-class">반</Label>
          <select
            id="n-class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-base"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {audience === "grade" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="n-grade">학년</Label>
          <select
            id="n-grade"
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            className="h-11 rounded-lg border border-input bg-background px-3 text-base"
          >
            {Object.entries(GRADE_LABEL).map(([g, label]) => (
              <option key={g} value={g}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="n-event">캘린더 표시 날짜 (선택)</Label>
        <Input
          id="n-event"
          type="date"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
        />
      </div>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={pinned}
          onChange={(e) => setPinned(e.target.checked)}
          className="size-5 accent-[var(--primary)]"
        />
        <span className="text-sm font-medium">상단 고정</span>
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button onClick={submit} disabled={loading} className="h-12 text-base">
        {loading ? "게시 중…" : "공지 게시"}
      </Button>
    </div>
  );
}
