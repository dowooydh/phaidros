"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// 반 상세의 하위 탭: 출결 · 수업일지 · 학생
export function ClassSubNav({ classId }: { classId: string }) {
  const pathname = usePathname();
  const base = `/classes/${classId}`;
  const tabs = [
    { href: base, label: "출결", exact: true },
    { href: `${base}/homework`, label: "숙제", exact: false },
    { href: `${base}/logs`, label: "수업일지", exact: false },
    { href: `${base}/students`, label: "학생", exact: false },
  ];

  return (
    <nav className="flex gap-1 rounded-xl bg-muted p-1">
      {tabs.map((t) => {
        const active = t.exact
          ? pathname === t.href
          : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "flex-1 rounded-lg py-2 text-center text-sm font-medium transition-colors",
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
