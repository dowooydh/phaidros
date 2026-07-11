"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ATTENDANCE_META,
  ATTENDANCE_ORDER,
  type AttendanceStatus,
} from "@/lib/attendance";
import { cn } from "@/lib/utils";

export type RosterStudent = {
  studentId: string;
  name: string;
  status: AttendanceStatus | null;
};

// 반 명단 — 학생마다 상태 버튼 한 번 탭으로 출결 체크 (기획서 §3.2).
// 체크 즉시 저장되고, DB 트리거가 학부모 알림을 만든다.
export function RosterCheck({
  sessionId,
  teacherId,
  initial,
}: {
  sessionId: string;
  teacherId: string;
  initial: RosterStudent[];
}) {
  const supabase = createClient();
  const [rows, setRows] = useState(initial);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(studentId: string, status: AttendanceStatus) {
    setError(null);
    setPending(studentId);
    const prev = rows;
    setRows((r) =>
      r.map((s) => (s.studentId === studentId ? { ...s, status } : s)),
    );
    const { error } = await supabase.from("attendance").upsert(
      {
        session_id: sessionId,
        student_id: studentId,
        status,
        checked_by: teacherId,
        checked_at: new Date().toISOString(),
      },
      { onConflict: "session_id,student_id" },
    );
    setPending(null);
    if (error) {
      setRows(prev);
      setError("저장에 실패했습니다. 다시 시도해 주세요.");
    }
  }

  const checkedCount = rows.filter((r) => r.status).length;

  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-sm text-muted-foreground">
        {rows.length}명 중 {checkedCount}명 체크됨
      </p>
      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {rows.map((s) => (
        <div key={s.studentId} className="rounded-xl border bg-card p-3">
          <p className="mb-2 font-semibold">{s.name}</p>
          <div className="grid grid-cols-5 gap-1.5">
            {ATTENDANCE_ORDER.map((status) => {
              const active = s.status === status;
              const meta = ATTENDANCE_META[status];
              return (
                <button
                  key={status}
                  type="button"
                  disabled={pending === s.studentId}
                  onClick={() => setStatus(s.studentId, status)}
                  className={cn(
                    "min-h-11 rounded-lg border text-sm font-medium transition-colors",
                    active
                      ? meta.button
                      : "border-input bg-background text-muted-foreground active:bg-accent",
                  )}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
