import { NextResponse } from "next/server";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// notifications insert 트리거(dispatch_push)가 호출한다.
// 해당 알림의 수신자 구독으로 웹 푸시를 발송한다.
export async function POST(request: Request) {
  const secret = process.env.PUSH_DISPATCH_SECRET;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  // 시크릿 미설정 또는 불일치면 거부
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!publicKey || !privateKey) {
    return NextResponse.json({ error: "no-vapid" }, { status: 200 });
  }

  const body = (await request.json().catch(() => null)) as {
    notification_id?: string;
  } | null;
  if (!body?.notification_id) {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
    publicKey,
    privateKey,
  );

  const supabase = createAdminClient();

  const { data: notification } = await supabase
    .from("notifications")
    .select("recipient_id, title, body, link")
    .eq("id", body.notification_id)
    .maybeSingle();
  if (!notification) {
    return NextResponse.json({ error: "not-found" }, { status: 200 });
  }

  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", notification.recipient_id);

  if (!subs?.length) {
    return NextResponse.json({ sent: 0 });
  }

  const payload = JSON.stringify({
    title: notification.title,
    body: notification.body ?? "",
    link: notification.link ?? "/",
  });

  let sent = 0;
  const stale: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          payload,
        );
        sent += 1;
      } catch (err) {
        // 만료·해지된 구독(404/410)은 정리
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) stale.push(s.id);
      }
    }),
  );

  if (stale.length) {
    await supabase.from("push_subscriptions").delete().in("id", stale);
  }

  return NextResponse.json({ sent });
}
