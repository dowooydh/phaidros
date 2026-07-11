"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import imageCompression from "browser-image-compression";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { SubmissionStatus } from "@/lib/homework";

type Picked = { id: string; file: File; preview: string };

// 학생 숙제 제출 — 사진 여러 장을 브라우저단에서 압축 후 Storage에 업로드하고
// submissions 행을 갱신한다 (기획서 §3.1, 코딩규칙: 브라우저 압축 → Storage, 서명 URL).
export function SubmitHomework({
  homeworkId,
  studentId,
  currentStatus,
  previousFiles,
}: {
  homeworkId: string;
  studentId: string;
  currentStatus: SubmissionStatus | null;
  previousFiles: string[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 재제출(redo_requested)이면 resubmitted, 그 외 최초/수정은 submitted
  const nextStatus: SubmissionStatus =
    currentStatus === "redo_requested" ? "resubmitted" : "submitted";

  function onPick(files: FileList | null) {
    if (!files) return;
    const next = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => ({
        id: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
      }));
    setPicked((p) => [...p, ...next]);
  }

  function remove(id: string) {
    setPicked((p) => p.filter((x) => x.id !== id));
  }

  async function submit() {
    setError(null);
    if (picked.length === 0) {
      setError("제출할 사진을 선택해 주세요.");
      return;
    }
    setBusy(true);
    try {
      const paths: string[] = [];
      for (let i = 0; i < picked.length; i++) {
        setProgress(`사진 ${i + 1}/${picked.length} 업로드 중…`);
        const compressed = await imageCompression(picked[i].file, {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
        });
        const path = `submissions/${homeworkId}/${studentId}/${crypto.randomUUID()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("homework")
          .upload(path, compressed, {
            contentType: "image/jpeg",
            upsert: false,
          });
        if (upErr) throw upErr;
        paths.push(path);
      }

      setProgress("제출 기록 저장 중…");
      const row = {
        homework_id: homeworkId,
        student_id: studentId,
        files: paths,
        status: nextStatus,
      };
      const { error: dbErr } = await supabase
        .from("submissions")
        .upsert(row, { onConflict: "homework_id,student_id" });
      if (dbErr) throw dbErr;

      // 이전 파일 정리 (실패해도 무시)
      if (previousFiles.length) {
        await supabase.storage.from("homework").remove(previousFiles);
      }

      setPicked([]);
      router.refresh();
    } catch {
      setError("제출에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <p className="font-semibold">
        {currentStatus === "redo_requested" ? "다시 제출하기" : "숙제 제출"}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => onPick(e.target.files)}
      />

      <div className="flex flex-wrap gap-2">
        {picked.map((p) => (
          <div
            key={p.id}
            className="relative size-24 overflow-hidden rounded-lg border"
          >
            <Image
              src={p.preview}
              alt="선택한 사진"
              fill
              sizes="96px"
              className="object-cover"
              unoptimized
            />
            <button
              type="button"
              onClick={() => remove(p.id)}
              aria-label="사진 제거"
              className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex size-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-muted-foreground active:bg-accent"
        >
          <ImagePlus className="size-6" />
          <span className="text-xs">사진 추가</span>
        </button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {progress && <p className="text-sm text-muted-foreground">{progress}</p>}

      <Button
        onClick={submit}
        disabled={busy || picked.length === 0}
        className="h-12 text-base"
      >
        {busy ? "제출 중…" : "제출하기"}
      </Button>
    </div>
  );
}
