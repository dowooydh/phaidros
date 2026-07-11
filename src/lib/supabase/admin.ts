import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseUrl } from "./env";

// 서버 전용 — RLS를 우회하는 service role 클라이언트.
// 반드시 Route Handler 등 서버 코드에서만 사용한다 (CLAUDE.md 규칙).
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error("SUPABASE_SECRET_KEY가 설정되지 않았습니다.");
  }
  return createSupabaseClient<Database>(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
