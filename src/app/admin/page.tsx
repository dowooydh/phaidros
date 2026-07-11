import Link from "next/link";
import { GraduationCap, School, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [students, teachers, classes] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("role", "teacher"),
    supabase.from("classes").select("id", { count: "exact", head: true }),
  ]);

  const stats = [
    { label: "재원 학생", value: students.count ?? 0, icon: GraduationCap, href: "/admin/students" },
    { label: "선생님", value: teachers.count ?? 0, icon: Users, href: "/admin/students" },
    { label: "반", value: classes.count ?? 0, icon: School, href: "/admin/classes" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">대시보드</h1>
        <p className="mt-1 text-muted-foreground">
          학원 현황을 한눈에 확인하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="flex items-center gap-4 py-6">
                <div className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary">
                  <Icon aria-hidden className="size-6" />
                </div>
                <div>
                  <p className="text-3xl font-bold tabular-nums">{value}</p>
                  <p className="text-sm text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        출결·숙제 통계와 열람률은 이후 단계에서 이 화면에 추가됩니다.
      </p>
    </div>
  );
}
