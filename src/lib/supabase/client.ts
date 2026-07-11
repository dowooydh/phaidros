import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./env";

// 클라이언트 컴포넌트 전용. anon key만 사용하며 실제 접근 제어는 RLS가 담당한다.
export function createClient() {
  return createBrowserClient(supabaseUrl(), supabaseAnonKey());
}
