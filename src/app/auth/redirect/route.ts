import { NextResponse } from "next/server";
import { getProfile, homePathFor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// 인증 직후 역할을 확인해 각자의 홈(또는 온보딩)으로 보낸다.
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`);

  const profile = await getProfile();
  return NextResponse.redirect(
    `${origin}${profile ? homePathFor(profile.role) : "/onboarding"}`,
  );
}
