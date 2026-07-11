import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { homePathFor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage() {
  // 이미 로그인했으면 각자의 홈으로.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const profile = await getProfile();
    redirect(profile ? homePathFor(profile.role) : "/onboarding");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-lg font-semibold">로그인</p>
        <p className="mt-1 text-muted-foreground">
          휴대폰 번호로 간편하게 시작하세요.
        </p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-muted-foreground">
        학원에서 받은 초대 코드가 있으신가요?
        <br />
        인증 후 코드를 입력하면 자녀와 연결됩니다.
      </p>
    </div>
  );
}
