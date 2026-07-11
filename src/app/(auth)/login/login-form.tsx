"use client";

import { useRouter } from "next/navigation";
import { PhoneAuth } from "@/components/auth/phone-auth";

export function LoginForm() {
  const router = useRouter();
  // 인증 성공 → 역할에 맞는 홈으로 보내는 서버 라우트로 이동.
  return <PhoneAuth onVerified={() => router.replace("/auth/redirect")} />;
}
