import Link from "next/link";
import { ClipboardCheck, GraduationCap, Megaphone, School, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { todayInSeoul, ATTENDANCE_META, ATTENDANCE_ORDER } from "@/lib/attendance";
import { timeAgo } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const today = todayInSeoul();

  const [students, teachers, classes, todayAttendance, pending, notices] =
    await Promise.all([
      supabase.from("students").select("id", { count: "exact", head: true }),
      supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "teacher"),
      supabase.from("classes").select("id", { count: "exact", head: true }),
      supabase
        .from("attendance")
        .select("status, sessions!inner(session_date)")
        .eq("sessions.session_date", today),
      supabase
        .from("submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "resubmitted"]),
      supabase
        .from("notices")
        .select("id, title, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  const stats = [
    { label: "재원 학생", value: students.count ?? 0, icon: GraduationCap, href: "/admin/students" },
    { label: "선생님", value: teachers.count ?? 0, icon: Users, href: "/admin/students" },
    { label: "반", value: classes.count ?? 0, icon: School, href: "/admin/classes" },
    { label: "미확인 숙제", value: pending.count ?? 0, icon: ClipboardCheck, href: "/admin" },
  ];

  // 오늘 출결 집계
  const counts = new Map<string, number>();
  for (const a of todayAttendance.data ?? []) {
    counts.set(a.status, (counts.get(a.status) ?? 0) + 1);
  }
  const totalChecked = todayAttendance.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">대시보드</h1>
        <p className="mt-1 text-muted-foreground">학원 현황을 한눈에 확인하세요.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="flex items-center gap-3 py-5">
                <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary">
                  <Icon aria-hidden className="size-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums">{value}</p>
                  <p className="text-sm text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>오늘 출결 요약</CardTitle>
          </CardHeader>
          <CardContent>
            {totalChecked === 0 ? (
              <p className="py-4 text-center text-muted-foreground">
                오늘 체크된 출결이 없습니다.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  오늘 총 {totalChecked}건 체크됨
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {ATTENDANCE_ORDER.map((s) => (
                    <div
                      key={s}
                      className="flex flex-col items-center gap-1 rounded-lg border py-3"
                    >
                      <span
                        className={cn("size-2.5 rounded-full", ATTENDANCE_META[s].dot)}
                      />
                      <span className="text-lg font-bold tabular-nums">
                        {counts.get(s) ?? 0}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {ATTENDANCE_META[s].label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="size-5" />
              최근 공지
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!notices.data?.length ? (
              <p className="py-4 text-center text-muted-foreground">
                등록된 공지가 없습니다.
              </p>
            ) : (
              <ul className="flex flex-col divide-y">
                {notices.data.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={`/admin/notices/${n.id}`}
                      className="flex items-center justify-between py-3 hover:text-primary"
                    >
                      <span className="font-medium">{n.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {timeAgo(n.created_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-sm text-muted-foreground">
        출결률·숙제 제출률 추이 그래프는 데이터가 쌓이면 이 화면에 추가됩니다.
      </p>
    </div>
  );
}
