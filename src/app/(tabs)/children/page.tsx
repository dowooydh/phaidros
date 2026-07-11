import type { Metadata } from "next";
import { Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { ComingSoonCard } from "@/components/common/coming-soon-card";

export const metadata: Metadata = { title: "자녀 현황" };

// 학부모 전용 — 자녀별 숙제·출결·일지 (이후 단계에서 채워진다).
export default async function ChildrenPage() {
  await requireRole("parent");
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">자녀 현황</h1>
      </header>
      <ComingSoonCard
        icon={Users}
        title="자녀별 현황"
        description="자녀의 출결·숙제·일지를 한 곳에서 보는 화면이 준비 중입니다."
      />
    </div>
  );
}
