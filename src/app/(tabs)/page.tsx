import Link from "next/link";
import { ChevronRight, Megaphone } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { NotificationBell } from "@/components/layout/notification-bell";
import { Card, CardContent } from "@/components/ui/card";

const ROLE_LABEL = {
  student: "학생",
  parent: "학부모",
  teacher: "선생님",
  admin: "관리자",
} as const;

// 홈 — 인사 + 최근 공지. 역할별 세부 위젯은 각 탭에서 제공.
export default async function HomePage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: notices } = await supabase
    .from("notices")
    .select("id, title, created_at, pinned")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(3);

  const roleHint: Record<string, string> = {
    student: "숙제와 출결을 확인해 보세요.",
    parent: "자녀의 현황을 확인해 보세요.",
    teacher: "오늘 수업 출결을 체크해 보세요.",
    admin: "",
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start justify-between px-1 pt-2 pb-1">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {ROLE_LABEL[profile.role]}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="text-primary">{profile.name}</span>님, 안녕하세요
          </h1>
          {roleHint[profile.role] && (
            <p className="mt-1 text-muted-foreground">
              {roleHint[profile.role]}
            </p>
          )}
        </div>
        <NotificationBell />
      </header>

      <section aria-label="공지" className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Megaphone className="size-4" />
            최근 공지
          </h2>
          <Link
            href="/notices"
            className="text-sm font-medium text-primary"
          >
            전체 보기
          </Link>
        </div>
        {!notices?.length ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              등록된 공지가 없습니다.
            </CardContent>
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {notices.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/notices/${n.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card px-4 py-4 active:bg-accent"
                >
                  <div className="flex-1">
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {timeAgo(n.created_at)}
                    </p>
                  </div>
                  <ChevronRight
                    aria-hidden
                    className="size-5 text-muted-foreground"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
