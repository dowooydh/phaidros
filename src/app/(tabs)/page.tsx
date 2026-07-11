import { BellRing, CalendarCheck, ClipboardList } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { ComingSoonCard } from "@/components/common/coming-soon-card";
import { NotificationBell } from "@/components/layout/notification-bell";

const ROLE_LABEL = {
  student: "학생",
  parent: "학부모",
  teacher: "선생님",
  admin: "관리자",
} as const;

// 홈 — 역할별 요약 (세부 위젯은 이후 단계에서 채워진다).
export default async function HomePage() {
  const profile = await requireProfile();

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between px-1 pt-2 pb-1">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {ROLE_LABEL[profile.role]}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="text-primary">{profile.name}</span>님, 안녕하세요
          </h1>
        </div>
        <NotificationBell />
      </header>

      <ComingSoonCard
        icon={CalendarCheck}
        title="오늘 수업·출결"
        description="출결 기능이 열리면 오늘 등원 현황이 여기에 표시됩니다."
      />
      <ComingSoonCard
        icon={ClipboardList}
        title="마감 임박 숙제"
        description="마감이 가까운 숙제를 여기에서 바로 확인할 수 있게 됩니다."
      />
      <ComingSoonCard
        icon={BellRing}
        title="최근 공지"
        description="학원의 새 공지가 도착하면 여기에 표시됩니다."
      />
    </div>
  );
}
