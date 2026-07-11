import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "./env";

// 모든 요청에서 Supabase 세션 토큰을 갱신한다. src/proxy.ts에서 호출된다.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getUser()가 만료된 토큰을 자동 갱신한다.
  // 인증 화면이 생기면(2단계 온보딩) 여기서 미로그인 리다이렉트를 처리한다.
  await supabase.auth.getUser();

  return response;
}
