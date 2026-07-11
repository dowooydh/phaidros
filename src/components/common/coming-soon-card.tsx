import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// 기능이 열리기 전 화면의 빈 상태 카드.
export function ComingSoonCard({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
        <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
          <Icon aria-hidden className="size-6" />
        </div>
        <p className="text-lg font-semibold">{title}</p>
        <p className="text-balance text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
