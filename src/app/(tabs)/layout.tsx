import { TabBar } from "@/components/layout/tab-bar";

// 하단 탭이 있는 모든 화면의 공통 셸.
// 모바일 우선 — 콘텐츠 폭을 max-w-lg로 제한하고 탭 바 높이만큼 아래 여백을 확보한다.
export default function TabsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg">
      <main className="px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <TabBar />
    </div>
  );
}
