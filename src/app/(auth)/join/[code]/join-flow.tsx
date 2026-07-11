"use client";

import { useEffect, useState } from "react";
import { PhoneAuth } from "@/components/auth/phone-auth";
import { RedeemCode } from "@/components/auth/redeem-code";
import { createClient } from "@/lib/supabase/client";

// 초대 링크(/join/CODE) 진입 흐름:
//  1) 로그인 여부 확인 → 미로그인이면 전화번호 인증
//  2) 인증되면 코드를 자동으로 채워 연결
export function JoinFlow({
  code,
  needName,
}: {
  code: string;
  needName: boolean;
}) {
  const supabase = createClient();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user));
  }, [supabase]);

  if (authed === null) {
    return <p className="text-center text-muted-foreground">잠시만요…</p>;
  }

  if (!authed) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-muted-foreground">
          먼저 휴대폰 번호로 본인 확인을 해주세요.
        </p>
        <PhoneAuth onVerified={() => setAuthed(true)} />
      </div>
    );
  }

  return <RedeemCode initialCode={code} needName={needName} lockCode />;
}
