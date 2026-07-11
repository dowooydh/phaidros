import type { Metadata } from "next";
import { School } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "반 편성" };

export default async function AdminClassesPage() {
  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name, schedule, users!classes_teacher_id_fkey(name)")
    .order("name");

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">반 편성</h1>
        <p className="mt-1 text-muted-foreground">
          반 개설·시간표·학생 배정은 이후 단계에서 여기에 추가됩니다.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>반 목록 ({classes?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!classes?.length ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <School aria-hidden className="size-8 text-muted-foreground" />
              <p className="text-muted-foreground">개설된 반이 없습니다.</p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y">
              {classes.map((c) => {
                const teacher = Array.isArray(c.users) ? c.users[0] : c.users;
                return (
                  <li key={c.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {c.schedule ?? "시간표 미정"}
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {teacher?.name} 선생님
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
