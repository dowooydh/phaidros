import type { Metadata } from "next";
import Link from "next/link";
import { NotebookPen, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { dueLabel, submissionLabel, type SubmissionStatus } from "@/lib/homework";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type HomeworkRow = {
  id: string;
  title: string;
  due_at: string;
  status: SubmissionStatus | null;
};

export const metadata: Metadata = { title: "자녀 현황" };

type Search = Promise<{ child?: string }>;

type TimelineItem = {
  id: string;
  kind: "class" | "counseling";
  title: string;
  body: string;
  created_at: string;
};

export default async function ChildrenPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  await requireRole("parent");
  const sp = await searchParams;
  const supabase = await createClient();

  // 자녀 목록
  const { data: links } = await supabase
    .from("parent_student")
    .select("students!inner(id, users!students_user_id_fkey(name))");
  const children = (links ?? []).map((r) => {
    const s = Array.isArray(r.students) ? r.students[0] : r.students;
    const u = Array.isArray(s?.users) ? s?.users[0] : s?.users;
    return { studentId: s?.id ?? "", name: u?.name ?? "자녀" };
  });
  const childId = sp.child ?? children[0]?.studentId ?? null;

  let timeline: TimelineItem[] = [];
  let homeworks: HomeworkRow[] = [];
  if (childId) {
    const cid: string = childId;
    // 자녀가 다니는 반
    const { data: enroll } = await supabase
      .from("enrollments")
      .select("class_id, classes!inner(name)")
      .eq("student_id", cid)
      .eq("status", "active");
    const classIds = (enroll ?? []).map((e) => e.class_id);
    const classNameById = new Map(
      (enroll ?? []).map((e) => {
        const c = Array.isArray(e.classes) ? e.classes[0] : e.classes;
        return [e.class_id, c?.name ?? "반"];
      }),
    );

    // 상담일지(자녀) + 수업일지(자녀 반) — RLS가 내부용을 자동 차단한다.
    const [{ data: counseling }, { data: classLogs }] = await Promise.all([
      supabase
        .from("logs")
        .select("id, body, created_at")
        .eq("type", "counseling")
        .eq("student_id", cid),
      classIds.length
        ? supabase
            .from("logs")
            .select("id, body, created_at, class_id")
            .eq("type", "class")
            .in("class_id", classIds)
        : Promise.resolve({ data: [] as { id: string; body: string; created_at: string; class_id: string }[] }),
    ]);

    timeline = [
      ...(counseling ?? []).map((l) => ({
        id: l.id,
        kind: "counseling" as const,
        title: "상담일지",
        body: l.body,
        created_at: l.created_at,
      })),
      ...(classLogs ?? []).map((l) => ({
        id: l.id,
        kind: "class" as const,
        title: `${classNameById.get(l.class_id ?? "") ?? "반"} 수업일지`,
        body: l.body,
        created_at: l.created_at,
      })),
    ].sort((a, b) => b.created_at.localeCompare(a.created_at));

    // 숙제 현황 (자녀 반 숙제 + 개별 숙제)
    const orParts = [`student_id.eq.${cid}`];
    if (classIds.length) orParts.push(`class_id.in.(${classIds.join(",")})`);
    const { data: hw } = await supabase
      .from("homeworks")
      .select("id, title, due_at, submissions(status, student_id)")
      .or(orParts.join(","))
      .order("due_at", { ascending: false })
      .limit(20);
    homeworks = (hw ?? []).map((h) => {
      const mine = (h.submissions ?? []).find((s) => s.student_id === cid);
      return {
        id: h.id,
        title: h.title,
        due_at: h.due_at,
        status: (mine?.status as SubmissionStatus | undefined) ?? null,
      };
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">자녀 현황</h1>
      </header>

      {children.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border bg-card py-12 text-center">
          <Users aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">연결된 자녀가 없습니다.</p>
        </div>
      ) : (
        <>
          {children.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {children.map((c) => (
                <Link
                  key={c.studentId}
                  href={`/children?child=${c.studentId}`}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium",
                    c.studentId === childId
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input text-muted-foreground",
                  )}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}

          {/* 숙제 현황 */}
          {homeworks.length > 0 && (
            <>
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">
                숙제 현황
              </h2>
              <ul className="flex flex-col gap-2">
                {homeworks.map((h) => {
                  const meta = submissionLabel(h.status);
                  const due = dueLabel(h.due_at);
                  return (
                    <li
                      key={h.id}
                      className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{h.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {due.text}
                        </p>
                      </div>
                      <Badge className={cn("border-0", meta.badge)}>
                        {meta.label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <h2 className="px-1 text-sm font-semibold text-muted-foreground">
            수업·상담일지
          </h2>
          {timeline.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border bg-card py-12 text-center">
              <NotebookPen aria-hidden className="size-8 text-muted-foreground" />
              <p className="text-muted-foreground">
                아직 도착한 일지가 없습니다.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {timeline.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-col gap-2 rounded-xl border bg-card p-4"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant={t.kind === "class" ? "secondary" : "default"}>
                      {t.title}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(t.created_at)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                    {t.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
