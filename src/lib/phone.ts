// 한국 휴대폰 번호를 Supabase Auth가 요구하는 E.164 형식으로 변환한다.
// 예: "010-1234-5678" / "01012345678" → "+821012345678"
export function toE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("82")) {
    return `+${digits}`;
  }
  if (digits.startsWith("0")) {
    return `+82${digits.slice(1)}`;
  }
  if (digits.length >= 9 && digits.length <= 11) {
    return `+82${digits}`;
  }
  return null;
}

// 화면 표시용: "01012345678" → "010-1234-5678"
export function formatPhone(input: string): string {
  const d = input.replace(/\D/g, "");
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return input;
}
