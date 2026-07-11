import type { Metadata } from "next";
import { BellRing, CircleUserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "더보기",
};

const MENU = [
  { icon: CircleUserRound, label: "내 정보" },
  { icon: BellRing, label: "알림 설정" },
] as const;

// 더보기 — 기획서 §4.2: 내 정보, 알림 설정. (2단계에서 수강료·결제 추가)
export default function MorePage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">더보기</h1>
      </header>

      <Card>
        <CardContent className="p-0">
          {MENU.map(({ icon: Icon, label }, i) => (
            <div key={label}>
              {i > 0 && <Separator />}
              <div className="flex min-h-14 items-center gap-3 px-5 py-3 text-muted-foreground">
                <Icon aria-hidden className="size-5" />
                <span className="flex-1 font-medium">{label}</span>
                <Badge variant="secondary">준비 중</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
