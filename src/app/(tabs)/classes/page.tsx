import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "반 관리" };

// 선생님 홈 — 담당 반 목록. 반을 누르면 오늘 출결 화면으로.
export default async function ClassesPage() {
  await requireRole("teacher", "admin");
  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, schedule, enrollments(count)")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">반 관리</h1>
        <p className="text-muted-foreground">반을 선택해 출결을 체크하세요.</p>
      </header>

      {!classes?.length ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            담당하는 반이 없습니다.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {classes.map((c) => {
            const count = c.enrollments?.[0]?.count ?? 0;
            return (
              <Link key={c.id} href={`/classes/${c.id}`}>
                <Card className="transition-colors active:bg-accent">
                  <CardContent className="flex items-center gap-4 py-5">
                    <div className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary">
                      <Users aria-hidden className="size-6" />
                    </div>
                    <div className="flex-1">
                      <p className="text-lg font-semibold">{c.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {c.schedule ?? "시간표 미정"} · 학생 {count}명
                      </p>
                    </div>
                    <ChevronRight
                      aria-hidden
                      className="size-5 text-muted-foreground"
                    />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
