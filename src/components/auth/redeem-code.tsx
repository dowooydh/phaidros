"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

// 초대 코드를 입력(또는 미리 채워진 값)받아 redeem_invite_code RPC를 호출한다.
// link_parent인 경우 이름이 필요할 수 있어 이름 입력을 함께 받는다.
export function RedeemCode({
  initialCode = "",
  needName = false,
  lockCode = false,
}: {
  initialCode?: string;
  needName?: boolean;
  lockCode?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function redeem() {
    setError(null);
    if (code.trim().length < 4) {
      setError("초대 코드를 입력해 주세요.");
      return;
    }
    if (needName && name.trim().length < 1) {
      setError("이름을 입력해 주세요.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.rpc("redeem_invite_code", {
      p_code: code.trim().toUpperCase(),
      p_name: name.trim() || undefined,
    });
    setLoading(false);
    if (error) {
      setError(error.message || "코드를 사용할 수 없습니다.");
      return;
    }
    router.replace("/auth/redirect");
  }

  return (
    <div className="flex flex-col gap-4">
      {needName && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">이름</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="학부모님 성함"
            className="h-12 text-lg"
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">초대 코드</Label>
        <Input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && redeem()}
          placeholder="예: ABCD2345"
          disabled={lockCode}
          className="h-12 text-center text-xl tracking-[0.2em]"
          maxLength={8}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button onClick={redeem} disabled={loading} className="h-12 text-base">
        {loading ? "연결 중…" : "연결하기"}
      </Button>
    </div>
  );
}
