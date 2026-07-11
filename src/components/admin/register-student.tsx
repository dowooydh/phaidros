"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { InviteLink } from "./invite-links";

type Result = { self_code: string; parent_code: string };

// 학생 등록 → 본인·학부모 초대코드 발급 (기획서 §8).
export function RegisterStudent() {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [grade, setGrade] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(Result & { name: string }) | null>(null);

  async function submit() {
    setError(null);
    if (name.trim().length < 1) {
      setError("학생 이름을 입력해 주세요.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_register_student", {
      p_name: name.trim(),
      p_school: school.trim() || undefined,
      p_grade: grade ? Number(grade) : undefined,
    });
    setLoading(false);
    if (error) {
      setError(error.message || "등록에 실패했습니다.");
      return;
    }
    const res = data as unknown as Result;
    setResult({ ...res, name: name.trim() });
    setName("");
    setSchool("");
    setGrade("");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>학생 등록</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="s-name">이름</Label>
            <Input
              id="s-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="s-school">학교 (선택)</Label>
            <Input
              id="s-school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="중앙중학교"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="s-grade">학년 (선택)</Label>
            <Input
              id="s-grade"
              type="number"
              min={1}
              max={12}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="7 (중1)"
            />
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button onClick={submit} disabled={loading} className="self-start">
          {loading ? "등록 중…" : "등록하고 코드 발급"}
        </Button>

        {result && (
          <div className="flex flex-col gap-3 rounded-lg bg-accent/50 p-4">
            <p className="text-sm">
              <span className="font-semibold text-primary">{result.name}</span>{" "}
              학생이 등록되었습니다. 아래 코드/링크를 전달해 주세요.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InviteLink label="학부모용" code={result.parent_code} />
              <InviteLink label="학생 본인용" code={result.self_code} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
