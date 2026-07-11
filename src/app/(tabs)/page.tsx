import { BellRing, CalendarCheck, ClipboardList } from "lucide-react";
import { ComingSoonCard } from "@/components/common/coming-soon-card";

// 홈 — 기획서 §4.2~4.4: 역할별 홈으로 분기될 화면.
// 인증(2단계 작업)이 붙기 전까지는 공통 빈 상태를 보여준다.
export default function HomePage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="px-1 pt-2 pb-1">
        <p className="text-sm font-medium text-muted-foreground">수학학원</p>
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          파이드로스
        </h1>
      </header>

      <section aria-label="오늘 수업">
        <ComingSoonCard
          icon={CalendarCheck}
          title="오늘 수업"
          description="로그인 기능이 열리면 오늘 수업과 등원 현황이 여기에 표시됩니다."
        />
      </section>

      <section aria-label="숙제">
        <ComingSoonCard
          icon={ClipboardList}
          title="마감 임박 숙제"
          description="마감이 가까운 숙제를 여기에서 바로 확인할 수 있게 됩니다."
        />
      </section>

      <section aria-label="공지">
        <ComingSoonCard
          icon={BellRing}
          title="최근 공지"
          description="학원의 새 공지가 도착하면 여기에 표시됩니다."
        />
      </section>
    </div>
  );
}
