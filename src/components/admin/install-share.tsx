"use client";

import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Check, Copy } from "lucide-react";

// 학부모에게 공유할 접속 링크 + QR. 현재 접속 주소(origin)를 그대로 쓰므로
// 배포(예: https://phaedrus.kr) 후에는 그 주소가 자동으로 표시된다.
export function InstallShare() {
  const [origin, setOrigin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // 접속 주소는 마운트 후에만 알 수 있다 (SSR 하이드레이션 불일치 방지).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);
  }, []);

  if (!origin) return null;

  const isLocal = /localhost|127\.0\.0\.1/.test(origin);

  async function copy() {
    await navigator.clipboard.writeText(origin!);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <div className="rounded-xl border bg-white p-3">
          <QRCodeCanvas value={origin} size={148} marginSize={0} />
        </div>
        <span className="text-xs text-muted-foreground">QR로 바로 접속</span>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        <div>
          <p className="mb-1 text-sm font-medium text-muted-foreground">
            접속 주소
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-muted px-3 py-2 text-sm font-semibold">
              {origin}
            </code>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              {copied ? (
                <Check className="size-4" />
              ) : (
                <Copy className="size-4" />
              )}
              복사
            </button>
          </div>
        </div>

        {isLocal ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            지금은 이 컴퓨터에서만 열리는 임시 주소예요. 배포(Vercel)한 뒤 이
            화면을 열면 학부모에게 보낼 실제 주소와 QR이 자동으로 표시됩니다.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            이 주소(또는 QR)를 학부모에게 전달하세요. 처음 접속하면 휴대폰 인증 후
            초대 코드로 자녀와 연결됩니다.
          </p>
        )}
      </div>
    </div>
  );
}
