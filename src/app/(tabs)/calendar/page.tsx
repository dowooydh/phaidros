import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { ComingSoonCard } from "@/components/common/coming-soon-card";

export const metadata: Metadata = {
  title: "캘린더",
};

// 캘린더 — 기획서 §3.2: 월간 출결 색깔 표시 + 수업 일정 + 학원 이벤트.
export default function CalendarPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">캘린더</h1>
      </header>

      <ComingSoonCard
        icon={CalendarDays}
        title="월간 캘린더"
        description="출결 기록과 수업 일정, 학원 이벤트를 한눈에 보는 캘린더가 준비 중입니다."
      />
    </div>
  );
}
