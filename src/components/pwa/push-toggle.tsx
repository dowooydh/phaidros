"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  isSubscribed,
  pushSupported,
  subscribePush,
  unsubscribePush,
} from "@/lib/push";

// 웹 푸시 켜기/끄기 (더보기 > 알림 설정). iOS는 홈 화면 추가 후에만 동작한다.
export function PushToggle({ userId }: { userId: string }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    // 브라우저 기능 감지는 마운트 후에만 가능 (SSR 하이드레이션 불일치 방지).
    const ok = pushSupported();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(ok);
    if (ok) isSubscribed().then(setOn);
  }, []);

  async function toggle() {
    setMsg(null);
    setBusy(true);
    try {
      if (on) {
        await unsubscribePush();
        setOn(false);
      } else {
        const res = await subscribePush(userId);
        if (res.ok) {
          setOn(true);
        } else {
          setMsg(
            res.reason === "denied"
              ? "알림 권한이 거부되었습니다. 브라우저 설정에서 허용해 주세요."
              : res.reason === "no-vapid"
                ? "푸시 설정이 아직 준비되지 않았습니다."
                : "알림을 켜지 못했습니다. 홈 화면에 추가한 뒤 다시 시도해 주세요.",
          );
        }
      }
    } finally {
      setBusy(false);
    }
  }

  if (supported === null) return null;
  if (!supported) {
    return (
      <p className="text-sm text-muted-foreground">
        이 브라우저에서는 푸시 알림을 지원하지 않습니다. 홈 화면에 추가하면 사용할
        수 있어요.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        onClick={toggle}
        disabled={busy}
        variant={on ? "outline" : "default"}
        className="h-12 justify-center gap-2 text-base"
      >
        {on ? (
          <>
            <BellOff className="size-5" />
            푸시 알림 끄기
          </>
        ) : (
          <>
            <Bell className="size-5" />
            푸시 알림 켜기
          </>
        )}
      </Button>
      {msg && <p className="text-sm text-destructive">{msg}</p>}
      {on && (
        <p className="text-sm text-muted-foreground">
          새 출결·일지·공지 알림을 푸시로 받습니다.
        </p>
      )}
    </div>
  );
}
