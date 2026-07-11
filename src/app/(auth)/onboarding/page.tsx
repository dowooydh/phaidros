import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, homePathFor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RedeemCode } from "@/components/auth/redeem-code";

export const metadata: Metadata = { title: "계정 연결" };

// 로그인은 했지만 아직 도메인 계정(users 행)이 없는 사용자의 코드 입력 화면.
export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await getProfile();
  if (profile) redirect(homePathFor(profile.role));

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <p className="text-lg font-semibold">초대 코드 입력</p>
        <p className="mt-1 text-muted-foreground">
          학원에서 받은 코드를 입력하면 자녀와 연결됩니다.
        </p>
      </div>
      {/* 최초 온보딩은 대개 학부모이므로 이름을 함께 받는다. */}
      <RedeemCode needName />
    </div>
  );
}
