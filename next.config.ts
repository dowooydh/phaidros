import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const nextConfig: NextConfig = {};

// Serwist 안정판(9.x)은 webpack 플러그인 방식이라 프로덕션 빌드는
// `next build --webpack`으로 실행한다 (package.json build 스크립트 참고).
// 개발(next dev, Turbopack)에서는 webpack 설정이 끼어들면 오류가 나므로
// 래퍼를 적용하지 않는다 — 서비스 워커는 프로덕션 빌드에서만 생성·등록된다.
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
});

export default process.env.NODE_ENV === "development"
  ? nextConfig
  : withSerwist(nextConfig);
