import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Button } from "@/components/ui/button";

// 관리자 대시보드 — PC 레이아웃 (기획서 §4.5). 관리자만 접근.
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireRole("admin");

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-xl font-bold text-primary">
              파이드로스
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              <AdminNavLink href="/admin">대시보드</AdminNavLink>
              <AdminNavLink href="/admin/students">학생·계정</AdminNavLink>
              <AdminNavLink href="/admin/classes">반 편성</AdminNavLink>
              <AdminNavLink href="/admin/notices">공지</AdminNavLink>
              <AdminNavLink href="/admin/install">앱 안내</AdminNavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {profile.name} 원장님
            </span>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="ghost" size="sm" className="gap-1.5">
                <LogOut aria-hidden className="size-4" />
                로그아웃
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}

function AdminNavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {children}
    </Link>
  );
}
