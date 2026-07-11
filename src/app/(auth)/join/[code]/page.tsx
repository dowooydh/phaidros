import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { JoinFlow } from "./join-flow";

export const metadata: Metadata = { title: "초대 링크" };

// 초대 링크: 코드로 대상(학생) 정보를 미리 보여준 뒤 인증·연결로 이어간다.
export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .rpc("preview_invite_code", { p_code: code.toUpperCase() })
    .maybeSingle();

  if (!data?.valid) {
    return (
      <div className="flex flex-col gap-3 text-center">
        <p className="text-lg font-semibold">사용할 수 없는 코드예요</p>
        <p className="text-muted-foreground">
          {data?.reason ?? "코드를 다시 확인해 주세요."} 학원에 문의해 주세요.
        </p>
      </div>
    );
  }

  const isParent = data.purpose === "link_parent";
  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-lg font-semibold">
          {isParent ? (
            <>
              <span className="text-primary">{data.target_name}</span> 학생의
              보호자로 연결합니다
            </>
          ) : (
            <>
              <span className="text-primary">{data.target_name}</span> 님, 환영해요
            </>
          )}
        </p>
        <p className="mt-1 text-muted-foreground">
          휴대폰 인증 후 바로 연결됩니다.
        </p>
      </div>
      <JoinFlow code={code.toUpperCase()} needName={isParent} />
    </div>
  );
}
