"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  House,
  Menu,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Tab = { href: string; label: string; icon: LucideIcon };

// 기획서 §4.1 — 하단 탭 4개: 홈 · 캘린더 · (역할별 핵심) · 더보기
// 세 번째 탭은 역할에 따라 바뀐다.
function tabsFor(role: UserRole): Tab[] {
  const roleTab: Record<UserRole, Tab> = {
    student: { href: "/homework", label: "숙제", icon: ClipboardList },
    parent: { href: "/children", label: "자녀 현황", icon: Users },
    teacher: { href: "/classes", label: "반 관리", icon: Users },
    admin: { href: "/homework", label: "숙제", icon: ClipboardList },
  };
  return [
    { href: "/", label: "홈", icon: House },
    { href: "/calendar", label: "캘린더", icon: CalendarDays },
    roleTab[role],
    { href: "/more", label: "더보기", icon: Menu },
  ];
}

export function TabBar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const tabs = tabsFor(role);

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-card"
    >
      <div className="mx-auto grid w-full max-w-lg grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {tabs.map(({ href, label, icon: Icon }) => {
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
