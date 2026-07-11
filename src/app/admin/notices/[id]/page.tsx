import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Eye, Pin } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { audienceLabel, type NoticeAudience } from "@/lib/notices";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "공지 상세" };

export default async function AdminNoticeDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("admin");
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

  const { data: statsData } = await supabase.rpc("notice_read_stats", {
    p_notice_id: id,
  });
  const stats = (statsData as { read: number; total: number } | null) ?? {
    read: 0,
    total: 0,
  };
  const rate = stats.total > 0 ? Math.round((stats.read / stats.total) * 100) : 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link
        href="/admin/notices"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        공지 목록
      </Link>

      <article className="flex flex-col gap-3 rounded-2xl border bg-card p-6">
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
        </div>
        <h1 className="text-2xl font-bold">{notice.title}</h1>
        {notice.event_date && (
          <div className="flex items-center gap-2 text-sm text-primary">
            <CalendarDays className="size-4" />
            {notice.event_date} 일정
          </div>
        )}
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
          {notice.body}
        </p>
      </article>

      <Card>
        <CardContent className="flex items-center gap-4 py-5">
          <div className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary">
            <Eye className="size-6" />
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums">
              {rate}%
              <span className="ml-2 text-base font-normal text-muted-foreground">
                ({stats.read} / {stats.total}명 열람)
              </span>
            </p>
            <p className="text-sm text-muted-foreground">공지 열람률</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
