import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ClipboardList } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueLabel, submissionLabel, type SubmissionStatus } from "@/lib/homework";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "숙제" };

// 학생 숙제 목록 (마감순). 각 숙제의 제출 상태를 함께 보여준다.
export default async function HomeworkListPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  // 학생 본인 레코드
  const { data: student } = await supabase
    .from("students")
    .select("id")
    .eq("user_id", profile.id)
    .maybeSingle();

  if (!student) {
    return (
      <div className="flex flex-col gap-4">
        <header className="px-1 pt-2 pb-1">
          <h1 className="text-2xl font-bold tracking-tight">숙제</h1>
        </header>
        <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
          학생 계정에서만 숙제를 볼 수 있어요.
        </p>
      </div>
    );
  }

  // RLS가 학생에게 보이는 숙제(자기 반+개별)만 반환한다.
  const { data: homeworks } = await supabase
    .from("homeworks")
    .select("id, title, due_at, submissions(status)")
    .order("due_at", { ascending: true });

  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">숙제</h1>
      </header>

      {!homeworks?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border bg-card py-12 text-center">
          <ClipboardList aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">받은 숙제가 없어요.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {homeworks.map((h) => {
            const sub = h.submissions?.[0];
            const meta = submissionLabel(
              (sub?.status as SubmissionStatus | undefined) ?? null,
            );
            const due = dueLabel(h.due_at);
            return (
              <li key={h.id}>
                <Link
                  href={`/homework/${h.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card px-4 py-4 active:bg-accent"
                >
                  <div className="flex-1">
                    <p className="font-semibold">{h.title}</p>
                    <p
                      className={cn(
                        "text-sm",
                        due.urgent
                          ? "text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {due.text}
                    </p>
                  </div>
                  <Badge className={cn("border-0", meta.badge)}>
                    {meta.label}
                  </Badge>
                  <ChevronRight
                    aria-hidden
                    className="size-5 text-muted-foreground"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
