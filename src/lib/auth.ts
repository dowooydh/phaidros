import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];

export type Profile = {
  id: string;
  name: string;
  role: UserRole;
};

// 현재 로그인 사용자의 도메인 프로필(users 행). 온보딩 미완료면 null.
// 요청 단위로 캐시해 중복 조회를 막는다.
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("users")
    .select("id, name, role")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return data ?? null;
});

// 로그인 + 온보딩 완료를 강제한다. 미로그인 → /login, 온보딩 미완료 → /onboarding.
export async function requireProfile(): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await getProfile();
  if (!profile) redirect("/onboarding");
  return profile;
}

// 특정 역할만 허용. 아니면 각자의 홈으로 돌려보낸다.
export async function requireRole(...roles: UserRole[]): Promise<Profile> {
  const profile = await requireProfile();
  if (!roles.includes(profile.role)) redirect(homePathFor(profile.role));
  return profile;
}

// 역할별 첫 화면 (기획서 §4.1 자동 분기).
export function homePathFor(role: UserRole): string {
  return role === "admin" ? "/admin" : "/";
}
