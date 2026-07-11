import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, CalendarCheck, ClipboardList, Megaphone, NotebookPen } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { MarkRead } from "./mark-read";

export const metadata: Metadata = { title: "알림" };

type NotifType = Database["public"]["Enums"]["notification_type"];

const ICON: Record<NotifType, LucideIcon> = {
  attendance: CalendarCheck,
  homework: ClipboardList,
  log: NotebookPen,
  notice: Megaphone,
  system: BellRing,
};

export default async function NotificationsPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const hasUnread = (items ?? []).some((n) => !n.read_at);

  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">알림</h1>
      </header>

      <MarkRead hasUnread={hasUnread} />

      {!items?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border bg-card py-14 text-center">
          <BellRing aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">아직 도착한 알림이 없어요.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((n) => {
            const Icon = ICON[n.type];
            const unread = !n.read_at;
            const body = (
              <div
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4",
                  unread ? "border-primary/30 bg-accent/40" : "bg-card",
                )}
              >
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <Icon aria-hidden className="size-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{n.title}</p>
                    {unread && (
                      <span className="size-2 rounded-full bg-destructive" />
                    )}
                  </div>
                  {n.body && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {n.body}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {timeAgo(n.created_at)}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={n.id}>
                {n.link ? <Link href={n.link}>{body}</Link> : body}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
