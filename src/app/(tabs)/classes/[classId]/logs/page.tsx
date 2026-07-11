import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { LogForm } from "@/components/logs/log-form";

export const metadata: Metadata = { title: "수업일지" };

export default async function ClassLogsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const profile = await requireRole("teacher", "admin");
  const { classId } = await params;
  const supabase = await createClient();

  const { data: logs } = await supabase
    .from("logs")
    .select("id, body, created_at, users!logs_author_id_fkey(name)")
    .eq("type", "class")
    .eq("class_id", classId)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-4">
      <LogForm authorId={profile.id} type="class" classId={classId} />

      <div className="flex flex-col gap-3">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">
          지난 수업일지
        </h2>
        {!logs?.length ? (
          <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
            아직 작성한 수업일지가 없습니다.
          </p>
        ) : (
          logs.map((l) => {
            const author = Array.isArray(l.users) ? l.users[0] : l.users;
            return (
              <article
                key={l.id}
                className="flex flex-col gap-2 rounded-xl border bg-card p-4"
              >
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                  {l.body}
                </p>
                <p className="text-xs text-muted-foreground">
                  {author?.name} · {timeAgo(l.created_at)}
                </p>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
