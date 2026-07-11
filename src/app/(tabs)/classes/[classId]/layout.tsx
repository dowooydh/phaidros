import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ClassSubNav } from "@/components/attendance/class-subnav";

// 반 상세 공통 셸 — 반 이름 헤더 + 하위 탭.
export default async function ClassLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ classId: string }>;
}) {
  await requireRole("teacher", "admin");
  const { classId } = await params;
  const supabase = await createClient();
  const { data: klass } = await supabase
    .from("classes")
    .select("id, name")
    .eq("id", classId)
    .maybeSingle();
  if (!klass) notFound();

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-2 px-1 pt-1">
        <Link
          href="/classes"
          aria-label="반 목록으로"
          className="rounded-md p-1 text-muted-foreground active:bg-accent"
        >
          <ChevronLeft className="size-6" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight">{klass.name}</h1>
      </header>
      <ClassSubNav classId={classId} />
      {children}
    </div>
  );
}
