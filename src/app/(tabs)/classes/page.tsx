import type { Metadata } from "next";
import { Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { ComingSoonCard } from "@/components/common/coming-soon-card";

export const metadata: Metadata = { title: "반 관리" };

// 선생님 전용 — 담당 반 명단·출결·일지 (이후 단계에서 채워진다).
export default async function ClassesPage() {
  await requireRole("teacher");
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">반 관리</h1>
      </header>
      <ComingSoonCard
        icon={Users}
        title="담당 반"
        description="담당 반 명단과 출결·일지 작성 화면이 준비 중입니다."
      />
    </div>
  );
}
