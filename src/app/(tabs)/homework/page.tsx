import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { ComingSoonCard } from "@/components/common/coming-soon-card";

export const metadata: Metadata = {
  title: "숙제",
};

// 숙제 — 기획서 §3.1. 이 탭은 로그인 역할에 따라 바뀔 예정
// (학생: 숙제 제출 / 학부모: 자녀 현황 / 선생님: 반 관리).
export default function HomeworkPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">숙제</h1>
      </header>

      <ComingSoonCard
        icon={ClipboardList}
        title="숙제 목록"
        description="숙제 확인과 사진 제출 기능이 준비 중입니다."
      />
    </div>
  );
}
