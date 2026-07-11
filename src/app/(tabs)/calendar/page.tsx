import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  ATTENDANCE_META,
  ATTENDANCE_ORDER,
  todayInSeoul,
  type AttendanceStatus,
} from "@/lib/attendance";
import { buildMonthGrid, monthRange, WEEKDAY_LABELS } from "@/lib/calendar";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "캘린더" };

type Search = Promise<{ y?: string; m?: string; child?: string }>;

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const supabase = await createClient();

  const today = todayInSeoul();
  const [ty, tm] = today.split("-").map(Number);
  const year = sp.y ? Number(sp.y) : ty;
  const month = sp.m ? Number(sp.m) : tm;
  const grid = buildMonthGrid(year, month);
  const { start, end } = monthRange(year, month);

  // 관찰 대상 학생 결정 (학생=본인, 학부모=자녀 선택)
  let children: { studentId: string; name: string }[] = [];
  let subjectStudentId: string | null = null;

  if (profile.role === "student") {
    const { data } = await supabase
      .from("students")
      .select("id")
      .eq("user_id", profile.id)
      .maybeSingle();
    subjectStudentId = data?.id ?? null;
  } else if (profile.role === "parent") {
    const { data } = await supabase
      .from("parent_student")
      .select("students!inner(id, users!students_user_id_fkey(name))");
    children = (data ?? []).map((r) => {
      const s = Array.isArray(r.students) ? r.students[0] : r.students;
      const u = Array.isArray(s?.users) ? s?.users[0] : s?.users;
      return { studentId: s?.id ?? "", name: u?.name ?? "자녀" };
    });
    subjectStudentId = sp.child ?? children[0]?.studentId ?? null;
  }

  // 출결 (해당 학생, 이번 달)
  const statusByDate = new Map<string, AttendanceStatus>();
  if (subjectStudentId) {
    const { data } = await supabase
      .from("attendance")
      .select("status, sessions!inner(session_date)")
      .eq("student_id", subjectStudentId)
      .gte("sessions.session_date", start)
      .lte("sessions.session_date", end);
    for (const a of data ?? []) {
      const s = Array.isArray(a.sessions) ? a.sessions[0] : a.sessions;
      if (s?.session_date) statusByDate.set(s.session_date, a.status);
    }
  }

  // 학원 이벤트 (event_date가 있는 공지)
  const { data: events } = await supabase
    .from("notices")
    .select("id, title, event_date")
    .not("event_date", "is", null)
    .gte("event_date", start)
    .lte("event_date", end)
    .order("event_date");
  const eventsByDate = new Map<string, string[]>();
  for (const e of events ?? []) {
    if (!e.event_date) continue;
    const list = eventsByDate.get(e.event_date) ?? [];
    list.push(e.title);
    eventsByDate.set(e.event_date, list);
  }

  const monthLabel = `${year}년 ${month}월`;
  const linkFor = (y: number, m: number) =>
    `/calendar?y=${y}&m=${m}${subjectStudentId ? `&child=${subjectStudentId}` : ""}`;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between px-1 pt-2">
        <h1 className="text-2xl font-bold tracking-tight">캘린더</h1>
      </header>

      {/* 자녀 선택 (형제 지원) */}
      {profile.role === "parent" && children.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {children.map((c) => (
            <Link
              key={c.studentId}
              href={`/calendar?y=${year}&m=${month}&child=${c.studentId}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium",
                c.studentId === subjectStudentId
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input text-muted-foreground",
              )}
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {/* 월 이동 */}
      <div className="flex items-center justify-between">
        <Link
          href={linkFor(grid.prev.year, grid.prev.month)}
          aria-label="이전 달"
          className="rounded-md p-2 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <span className="text-lg font-semibold">{monthLabel}</span>
        <Link
          href={linkFor(grid.next.year, grid.next.month)}
          aria-label="다음 달"
          className="rounded-md p-2 text-muted-foreground active:bg-accent"
        >
          <ChevronRight className="size-5" />
        </Link>
      </div>

      {/* 그리드 */}
      <div className="rounded-2xl border bg-card p-2">
        <div className="grid grid-cols-7">
          {WEEKDAY_LABELS.map((w, i) => (
            <div
              key={w}
              className={cn(
                "py-2 text-center text-xs font-medium",
                i === 0 ? "text-red-500" : "text-muted-foreground",
              )}
            >
              {w}
            </div>
          ))}
          {grid.weeks.flat().map((date, i) => {
            if (!date) return <div key={i} className="aspect-square" />;
            const day = Number(date.split("-")[2]);
            const status = statusByDate.get(date);
            const hasEvent = eventsByDate.has(date);
            const isToday = date === today;
            return (
              <div
                key={date}
                className="flex aspect-square flex-col items-center justify-start gap-1 py-1.5"
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-sm",
                    isToday && "bg-primary font-semibold text-primary-foreground",
                    i % 7 === 0 && !isToday && "text-red-500",
                  )}
                >
                  {day}
                </span>
                <div className="flex gap-0.5">
                  {status && (
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        ATTENDANCE_META[status].dot,
                      )}
                    />
                  )}
                  {hasEvent && (
                    <span className="size-1.5 rounded-full bg-primary" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 범례 */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 px-1 text-sm">
        {ATTENDANCE_ORDER.map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", ATTENDANCE_META[s].dot)} />
            {ATTENDANCE_META[s].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" />
          학원 일정
        </span>
      </div>

      {/* 이번 달 이벤트 목록 */}
      {events && events.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            이번 달 일정
          </h2>
          {events.map((e) => (
            <div
              key={e.id}
              className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3"
            >
              <span className="text-sm font-semibold text-primary">
                {Number(e.event_date!.split("-")[2])}일
              </span>
              <span className="text-sm">{e.title}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
