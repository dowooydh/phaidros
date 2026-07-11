import { redirect } from "next/navigation";
import { requireProfile, homePathFor } from "@/lib/auth";
import { TabBar } from "@/components/layout/tab-bar";

// 하단 탭이 있는 모든 화면의 공통 셸.
// 로그인·온보딩을 강제하고(requireProfile), 관리자는 PC 대시보드로 보낸다.
export default async function TabsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile();
  if (profile.role === "admin") redirect(homePathFor("admin"));

  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg">
      <main className="px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <TabBar role={profile.role} />
    </div>
  );
}
