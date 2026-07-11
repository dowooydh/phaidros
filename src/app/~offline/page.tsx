import { WifiOff } from "lucide-react";

export const metadata = { title: "오프라인" };

// 오프라인 폴백 셸 (Serwist가 미리 캐시). 네트워크 없이도 앱 껍데기가 뜬다.
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-accent text-primary">
        <WifiOff aria-hidden className="size-8" />
      </div>
      <h1 className="text-xl font-bold">인터넷 연결이 없어요</h1>
      <p className="text-muted-foreground">
        네트워크에 다시 연결되면 자동으로 이어집니다. 잠시 후 다시 시도해 주세요.
      </p>
    </div>
  );
}
