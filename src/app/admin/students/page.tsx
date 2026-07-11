import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterStudent } from "@/components/admin/register-student";

export const metadata: Metadata = { title: "학생·계정" };

const GRADE_LABEL: Record<number, string> = {
  1: "초1", 2: "초2", 3: "초3", 4: "초4", 5: "초5", 6: "초6",
  7: "중1", 8: "중2", 9: "중3", 10: "고1", 11: "고2", 12: "고3",
};

export default async function AdminStudentsPage() {
  const supabase = await createClient();
  const { data: students } = await supabase
    .from("students")
    .select("id, school, grade, status, users!students_user_id_fkey(name, auth_user_id)")
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">학생·계정</h1>
        <p className="mt-1 text-muted-foreground">
          학생을 등록하면 학부모용·학생용 초대 코드가 발급됩니다.
        </p>
      </div>

      <RegisterStudent />

      <Card>
        <CardHeader>
          <CardTitle>재원 학생 ({students?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!students?.length ? (
            <p className="py-6 text-center text-muted-foreground">
              아직 등록된 학생이 없습니다. 위에서 첫 학생을 등록해 보세요.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">이름</th>
                    <th className="py-2 pr-4 font-medium">학교</th>
                    <th className="py-2 pr-4 font-medium">학년</th>
                    <th className="py-2 pr-4 font-medium">계정 연결</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const user = Array.isArray(s.users) ? s.users[0] : s.users;
                    return (
                      <tr key={s.id} className="border-b last:border-0">
                        <td className="py-3 pr-4 font-medium">{user?.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {s.school ?? "—"}
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {s.grade ? GRADE_LABEL[s.grade] : "—"}
                        </td>
                        <td className="py-3 pr-4">
                          {user?.auth_user_id ? (
                            <Badge>연결됨</Badge>
                          ) : (
                            <Badge variant="secondary">대기 중</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
