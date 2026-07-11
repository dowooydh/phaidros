// NEXT_PUBLIC_* 환경변수는 빌드 시점에 문자열로 치환되므로
// 반드시 `process.env.NEXT_PUBLIC_…` 리터럴 그대로 참조해야 한다.

export function supabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL이 비어 있습니다. .env.local 파일을 확인해 주세요.",
    );
  }
  return url;
}

export function supabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY가 비어 있습니다. .env.local 파일을 확인해 주세요.",
    );
  }
  return key;
}
