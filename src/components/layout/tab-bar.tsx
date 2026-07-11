"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, House, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

// 기획서 §4.1 — 하단 탭 4개: 홈 · 캘린더 · (역할별 핵심) · 더보기
// 세 번째 탭은 로그인 역할에 따라 바뀔 예정
// (학생: 숙제 / 학부모: 자녀 현황 / 선생님: 반 관리). 지금은 숙제로 둔다.
const TABS = [
  { href: "/", label: "홈", icon: House },
  { href: "/calendar", label: "캘린더", icon: CalendarDays },
  { href: "/homework", label: "숙제", icon: ClipboardList },
  { href: "/more", label: "더보기", icon: Menu },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-card"
    >
      <div className="mx-auto grid w-full max-w-lg grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                aria-hidden
                className="size-6"
                strokeWidth={active ? 2.4 : 1.8}
              />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
