"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

// 초대 코드와 링크를 복사할 수 있게 보여준다.
export function InviteLink({
  label,
  code,
}: {
  label: string;
  code: string;
}) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  async function copy(kind: "code" | "link") {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = kind === "code" ? code : `${origin}/join/${code}`;
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border p-3">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <code className="flex-1 rounded bg-muted px-2 py-1 text-center text-lg font-semibold tracking-[0.2em]">
          {code}
        </code>
        <button
          type="button"
          onClick={() => copy("code")}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium hover:bg-accent"
        >
          {copied === "code" ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
          코드
        </button>
        <button
          type="button"
          onClick={() => copy("link")}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium hover:bg-accent"
        >
          {copied === "link" ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
          링크
        </button>
      </div>
    </div>
  );
}
