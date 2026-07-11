import type { Metadata } from "next";
import Link from "next/link";
import { Pin } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { audienceLabel, type NoticeAudience } from "@/lib/notices";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ComposeNotice } from "@/components/notices/compose-notice";

export const metadata: Metadata = { title: "공지 관리" };

export default async function AdminNoticesPage() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const [{ data: classes }, { data: notices }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name"),
    supabase
      .from("notices")
      .select("id, title, audience, grade, pinned, created_at, classes!notices_class_id_fkey(name)")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">공지</h1>
        <p className="mt-1 text-muted-foreground">
          전체·반·학년 대상으로 공지를 게시하고 열람률을 확인하세요.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>공지 작성</CardTitle>
        </CardHeader>
        <CardContent>
          <ComposeNotice
            authorId={profile.id}
            isAdmin
            classes={classes ?? []}
            returnTo="/admin/notices"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>게시한 공지 ({notices?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!notices?.length ? (
            <p className="py-6 text-center text-muted-foreground">
              아직 게시한 공지가 없습니다.
            </p>
          ) : (
            <ul className="flex flex-col divide-y">
              {notices.map((n) => {
                const klass = Array.isArray(n.classes)
                  ? n.classes[0]
                  : n.classes;
                return (
                  <li key={n.id}>
                    <Link
                      href={`/admin/notices/${n.id}`}
                      className="flex items-center gap-3 py-3 hover:text-primary"
                    >
                      {n.pinned && (
                        <Pin className="size-4 shrink-0 text-primary" />
                      )}
                      <span className="flex-1 font-medium">{n.title}</span>
                      <Badge variant="secondary">
                        {audienceLabel(n.audience as NoticeAudience, {
                          className: klass?.name,
                          grade: n.grade,
                        })}
                      </Badge>
                      <span className="w-20 text-right text-sm text-muted-foreground">
                        {timeAgo(n.created_at)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
