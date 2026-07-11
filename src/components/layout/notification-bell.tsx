import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

// 홈 헤더의 알림 종. 안 읽은 알림 수를 배지로 보여준다.
export async function NotificationBell() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  const unread = count ?? 0;

  return (
    <Link
      href="/notifications"
      aria-label={`알림${unread > 0 ? ` ${unread}건` : ""}`}
      className="relative rounded-full p-2 text-foreground active:bg-accent"
    >
      <Bell className="size-6" />
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold leading-none text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
