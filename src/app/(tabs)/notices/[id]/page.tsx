import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Eye, Pin } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { audienceLabel, type NoticeAudience } from "@/lib/notices";
import { Badge } from "@/components/ui/badge";
import { MarkNoticeRead } from "./mark-read";

export const metadata: Metadata = { title: "공지" };

export default async function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const { id } = await params;
  const supabase = await createClient();

  const { data: notice } = await supabase
    .from("notices")
    .select("id, title, body, audience, grade, pinned, event_date, created_at, classes!notices_class_id_fkey(name)")
    .eq("id", id)
    .maybeSingle();
  if (!notice) notFound();

  const klass = Array.isArray(notice.classes)
    ? notice.classes[0]
    : notice.classes;

  const isStaff = profile.role === "teacher" || profile.role === "admin";
  let stats: { read: number; total: number } | null = null;
  if (isStaff) {
    const { data } = await supabase.rpc("notice_read_stats", {
      p_notice_id: id,
    });
    if (data && typeof data === "object") {
      stats = data as { read: number; total: number };
    }
  }

  const createdLabel = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  }).format(new Date(notice.created_at));

  return (
    <div className="flex flex-col gap-4">
      <MarkNoticeRead noticeId={id} userId={profile.id} />

      <header className="flex items-center gap-2 px-1 pt-1">
        <Link
          href="/notices"
          aria-label="공지 목록으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-6" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight">공지</h1>
      </header>

      <article className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          {notice.pinned && (
            <Badge className="gap-1">
              <Pin className="size-3" />
              고정
            </Badge>
          )}
          <Badge variant="secondary">
            {audienceLabel(notice.audience as NoticeAudience, {
              className: klass?.name,
              grade: notice.grade,
            })}
          </Badge>
          <span className="text-sm text-muted-foreground">{createdLabel}</span>
        </div>

        <h2 className="text-xl font-bold">{notice.title}</h2>

        {notice.event_date && (
          <div className="flex items-center gap-2 text-sm text-primary">
            <CalendarDays className="size-4" />
            <span>
              {new Intl.DateTimeFormat("ko-KR", {
                month: "long",
                day: "numeric",
                weekday: "short",
                timeZone: "Asia/Seoul",
              }).format(new Date(`${notice.event_date}T00:00:00+09:00`))}{" "}
              일정
            </span>
          </div>
        )}

        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
          {notice.body}
        </p>
      </article>

      {isStaff && stats && (
        <div className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3">
          <Eye className="size-5 text-muted-foreground" />
          <span className="text-sm">
            열람 <span className="font-semibold text-primary">{stats.read}</span>
            {" / "}
            {stats.total}명
            {stats.total > 0 && (
              <span className="ml-1 text-muted-foreground">
                ({Math.round((stats.read / stats.total) * 100)}%)
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
