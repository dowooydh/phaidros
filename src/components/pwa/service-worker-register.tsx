"use client";

import { useEffect } from "react";

// 서비스 워커 등록. 개발 모드에서는 SW를 빌드하지 않으므로 프로덕션에서만 등록한다.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // 등록 실패는 조용히 무시 (앱은 SW 없이도 동작)
    });
  }, []);
  return null;
}
