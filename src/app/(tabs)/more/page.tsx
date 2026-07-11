import type { Metadata } from "next";
import { CircleUserRound, LogOut } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InstallGuide } from "@/components/pwa/install-guide";
import { PushToggle } from "@/components/pwa/push-toggle";

export const metadata: Metadata = { title: "더보기" };

const ROLE_LABEL = {
  student: "학생",
  parent: "학부모",
  teacher: "선생님",
  admin: "관리자",
} as const;

export default async function MorePage() {
  const profile = await requireProfile();

  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">더보기</h1>
      </header>

      <Card>
        <CardContent className="flex items-center gap-3 py-5">
          <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
            <CircleUserRound aria-hidden className="size-7" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold">{profile.name}</span>
            <span className="text-sm text-muted-foreground">
              {ROLE_LABEL[profile.role]}
            </span>
          </div>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">
          알림 설정
        </h2>
        <div className="rounded-2xl border bg-card p-4">
          <PushToggle userId={profile.id} />
        </div>
      </section>

      <InstallGuide />

      <form action="/auth/signout" method="post" className="mt-2">
        <Button
          type="submit"
          variant="outline"
          className="h-12 w-full justify-center gap-2 text-base"
        >
          <LogOut aria-hidden className="size-5" />
          로그아웃
        </Button>
      </form>
    </div>
  );
}
