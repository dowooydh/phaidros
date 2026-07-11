import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Serwist가 빌드 시 생성하는 서비스 워커 번들
    "public/sw.js",
    // supabase gen types 로 생성되는 파일
    "src/lib/supabase/database.types.ts",
    "supabase/**",
  ]),
]);

export default eslintConfig;
