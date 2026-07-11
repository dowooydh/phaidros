import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ComposeNotice } from "@/components/notices/compose-notice";

export const metadata: Metadata = { title: "공지 작성" };

export default async function NewNoticePage() {
  const profile = await requireRole("teacher", "admin");
  const supabase = await createClient();
  const isAdmin = profile.role === "admin";

  // 관리자는 전체 반, 선생님은 담당 반만 (RLS가 이미 담당 반만 반환)
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-2 px-1 pt-1">
        <Link
          href="/notices"
          aria-label="공지 목록으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-6" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight">공지 작성</h1>
      </header>
      <ComposeNotice
        authorId={profile.id}
        isAdmin={isAdmin}
        classes={classes ?? []}
      />
    </div>
  );
}
