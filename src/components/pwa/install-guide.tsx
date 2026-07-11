"use client";

import { useEffect, useState } from "react";
import { Check, Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// 홈 화면 추가(PWA 설치) 안내 — iOS/Android 별 (기획서 §8, §10).
// iOS 웹 푸시는 홈 화면 추가 후에만 동작하므로 온보딩에서 강조한다.
export function InstallGuide() {
  const [platform, setPlatform] = useState<
    "standalone" | "ios" | "android" | "other" | null
  >(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    // 플랫폼 감지는 마운트 후에만 가능 (SSR 하이드레이션 불일치 방지).
    /* eslint-disable react-hooks/set-state-in-effect */
    if (standalone) {
      setPlatform("standalone");
      return;
    }
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) setPlatform("ios");
    else if (/android/.test(ua)) setPlatform("android");
    else setPlatform("other");
    /* eslint-enable react-hooks/set-state-in-effect */

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (platform === null) return null;

  if (platform === "standalone") {
    return (
      <div className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        <Check className="size-5 text-emerald-500" />
        홈 화면에 설치되어 있어요. 푸시 알림을 받을 수 있습니다.
      </div>
    );
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferred(null);
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <p className="font-semibold">홈 화면에 추가</p>
      <p className="text-sm text-muted-foreground">
        앱처럼 빠르게 열고, 푸시 알림을 받으려면 홈 화면에 추가하세요.
      </p>

      {platform === "ios" && (
        <ol className="flex flex-col gap-2 text-sm">
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
              1
            </span>
            <span className="flex items-center gap-1">
              사파리 하단의 공유 <Share className="size-4" /> 버튼을 누르세요.
            </span>
          </li>
          <li className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
              2
            </span>
            <span>&lsquo;홈 화면에 추가&rsquo;를 선택하세요.</span>
          </li>
        </ol>
      )}

      {platform === "android" &&
        (installed ? (
          <p className="flex items-center gap-2 text-sm text-emerald-600">
            <Check className="size-5" /> 설치를 시작했어요.
          </p>
        ) : deferred ? (
          <Button onClick={install} className="h-12 gap-2 text-base">
            <Download className="size-5" />앱 설치하기
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            브라우저 메뉴(⋮)에서 &lsquo;앱 설치&rsquo; 또는 &lsquo;홈 화면에
            추가&rsquo;를 선택하세요.
          </p>
        ))}

      {platform === "other" && (
        <p className="text-sm text-muted-foreground">
          브라우저 메뉴에서 &lsquo;설치&rsquo; 또는 &lsquo;홈 화면에 추가&rsquo;를
          선택하세요.
        </p>
      )}
    </div>
  );
}
