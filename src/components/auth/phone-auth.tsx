"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { formatPhone, toE164 } from "@/lib/phone";

// 전화번호 + 인증번호(OTP) 로그인. 인증 성공 후 onVerified를 호출한다.
// (로그인 화면은 역할별 홈으로, 온보딩 화면은 코드 입력 단계로 이어진다.)
export function PhoneAuth({
  onVerified,
  submitLabel = "인증하고 계속",
}: {
  onVerified: () => void;
  submitLabel?: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendOtp() {
    setError(null);
    const e164 = toE164(phone);
    if (!e164) {
      setError("올바른 휴대폰 번호를 입력해 주세요.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: e164 });
    setLoading(false);
    if (error) {
      setError("인증번호 전송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setStep("otp");
  }

  async function verifyOtp() {
    setError(null);
    const e164 = toE164(phone);
    if (!e164) return;
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: "sms",
    });
    setLoading(false);
    if (error) {
      setError("인증번호가 올바르지 않습니다. 다시 확인해 주세요.");
      return;
    }
    router.refresh();
    onVerified();
  }

  if (step === "phone") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">휴대폰 번호</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="010-1234-5678"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && sendOtp()}
            className="h-12 text-lg"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button
          onClick={sendOtp}
          disabled={loading}
          className="h-12 text-base"
        >
          {loading ? "전송 중…" : "인증번호 받기"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="otp">인증번호</Label>
        <p className="text-sm text-muted-foreground">
          {formatPhone(phone)}로 보낸 6자리 숫자를 입력해 주세요.
        </p>
        <Input
          id="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && verifyOtp()}
          className="h-12 text-center text-2xl tracking-[0.3em]"
          maxLength={6}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button onClick={verifyOtp} disabled={loading} className="h-12 text-base">
        {loading ? "확인 중…" : submitLabel}
      </Button>
      <button
        type="button"
        onClick={() => {
          setStep("phone");
          setOtp("");
          setError(null);
        }}
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        번호를 다시 입력할게요
      </button>
    </div>
  );
}
