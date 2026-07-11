import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Pencil, Pin } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { audienceLabel, type NoticeAudience } from "@/lib/notices";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "공지" };

export default async function NoticesPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  // RLS가 대상자에게 보이는 공지만 반환. 고정 먼저, 그다음 최신순.
  const { data: notices } = await supabase
    .from("notices")
    .select("id, title, audience, grade, pinned, created_at, classes!notices_class_id_fkey(name)")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });

  const canCompose = profile.role === "teacher" || profile.role === "admin";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">공지</h1>
        {canCompose && (
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/notices/new">
              <Pencil className="size-4" />
              작성
            </Link>
          </Button>
        )}
      </header>

      {!notices?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border bg-card py-12 text-center">
          <Megaphone aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">등록된 공지가 없습니다.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {notices.map((n) => {
            const klass = Array.isArray(n.classes) ? n.classes[0] : n.classes;
            return (
              <li key={n.id}>
                <Link
                  href={`/notices/${n.id}`}
                  className="flex flex-col gap-1.5 rounded-xl border bg-card p-4 active:bg-accent"
                >
                  <div className="flex items-center gap-2">
                    {n.pinned && (
                      <Pin
                        aria-label="고정"
                        className="size-4 shrink-0 text-primary"
                      />
                    )}
                    <span className="flex-1 font-semibold">{n.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {audienceLabel(n.audience as NoticeAudience, {
                        className: klass?.name,
                        grade: n.grade,
                      })}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(n.created_at)}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
