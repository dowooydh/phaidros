import type { Metadata } from "next";
import Link from "next/link";
import { Apple, Bot, Share, SquarePlus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InstallShare } from "@/components/admin/install-share";

export const metadata: Metadata = { title: "앱 안내" };

// 학부모에게 앱을 안내하기 위한 관리자용 화면 (기획서 §8).
// APK가 아니라 PWA(홈 화면 추가) 방식 — 접속 링크·QR·설치 안내를 제공한다.
export default async function AdminInstallPage() {
  await requireRole("admin");

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">앱 안내</h1>
        <p className="mt-1 text-muted-foreground">
          파이드로스는 홈 화면에 추가해서 앱처럼 쓰는 방식입니다. 아래 주소·QR을
          학부모에게 전달하세요.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>접속 링크 · QR</CardTitle>
        </CardHeader>
        <CardContent>
          <InstallShare />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Apple className="size-5" />
              아이폰 (Safari)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-3 text-sm">
              <Step n={1}>
                <span className="inline-flex items-center gap-1">
                  하단의 공유 <Share className="size-4" /> 버튼을 누릅니다.
                </span>
              </Step>
              <Step n={2}>
                <span className="inline-flex items-center gap-1">
                  <SquarePlus className="size-4" /> &lsquo;홈 화면에 추가&rsquo;를
                  선택합니다.
                </span>
              </Step>
              <Step n={3}>추가된 아이콘으로 앱을 엽니다.</Step>
            </ol>
            <p className="mt-3 rounded-lg bg-accent/50 px-3 py-2 text-xs text-muted-foreground">
              아이폰은 홈 화면에 추가한 뒤에만 푸시 알림이 동작합니다. 설치를 꼭
              안내해 주세요.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="size-5" />
              안드로이드 (Chrome)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-3 text-sm">
              <Step n={1}>주소로 접속하면 &lsquo;앱 설치&rsquo; 안내가 뜹니다.</Step>
              <Step n={2}>
                안내가 없으면 메뉴(⋮) → &lsquo;앱 설치&rsquo; 또는 &lsquo;홈 화면에
                추가&rsquo;를 선택합니다.
              </Step>
              <Step n={3}>추가된 아이콘으로 앱을 엽니다.</Step>
            </ol>
          </CardContent>
        </Card>
      </div>

      <p className="text-sm text-muted-foreground">
        자녀별 초대 코드·링크는{" "}
        <Link href="/admin/students" className="font-medium text-primary">
          학생·계정
        </Link>{" "}
        화면에서 발급합니다.
      </p>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}
