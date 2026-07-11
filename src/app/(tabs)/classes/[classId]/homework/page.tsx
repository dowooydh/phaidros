import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueLabel } from "@/lib/homework";
import { CreateHomework } from "@/components/homework/create-homework";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "숙제" };

export default async function ClassHomeworkPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const profile = await requireRole("teacher", "admin");
  const { classId } = await params;
  const supabase = await createClient();

  // 반 숙제 + 제출 수 집계
  const { data: homeworks } = await supabase
    .from("homeworks")
    .select("id, title, due_at, submissions(count)")
    .eq("class_id", classId)
    .order("due_at", { ascending: false });

  const { count: rosterCount } = await supabase
    .from("enrollments")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId)
    .eq("status", "active");

  return (
    <div className="flex flex-col gap-4">
      <CreateHomework authorId={profile.id} classId={classId} />

      <div className="flex flex-col gap-3">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">
          등록한 숙제
        </h2>
        {!homeworks?.length ? (
          <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
            아직 등록한 숙제가 없습니다.
          </p>
        ) : (
          homeworks.map((h) => {
            const due = dueLabel(h.due_at);
            const submitted = h.submissions?.[0]?.count ?? 0;
            return (
              <Link
                key={h.id}
                href={`/classes/${classId}/homework/${h.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card px-4 py-4 active:bg-accent"
              >
                <div className="flex-1">
                  <p className="font-semibold">{h.title}</p>
                  <p
                    className={cn(
                      "text-sm",
                      due.urgent ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {due.text}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    제출 {submitted} / {rosterCount ?? 0}명
                  </p>
                </div>
                <ChevronRight
                  aria-hidden
                  className="size-5 text-muted-foreground"
                />
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
