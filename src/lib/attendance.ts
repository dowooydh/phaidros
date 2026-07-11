import type { Database } from "@/lib/supabase/database.types";

export type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

// 기획서 §3.2 색상: 출석=초록, 지각=노랑, 결석=빨강, 보강=파랑 (조퇴=주황 추가)
export const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; dot: string; badge: string; button: string }
> = {
  present: {
    label: "출석",
    dot: "bg-emerald-500",
    badge: "bg-emerald-100 text-emerald-700",
    button: "bg-emerald-500 text-white border-emerald-500",
  },
  late: {
    label: "지각",
    dot: "bg-amber-400",
    badge: "bg-amber-100 text-amber-700",
    button: "bg-amber-400 text-white border-amber-400",
  },
  absent: {
    label: "결석",
    dot: "bg-red-500",
    badge: "bg-red-100 text-red-700",
    button: "bg-red-500 text-white border-red-500",
  },
  early_leave: {
    label: "조퇴",
    dot: "bg-orange-500",
    badge: "bg-orange-100 text-orange-700",
    button: "bg-orange-500 text-white border-orange-500",
  },
  makeup: {
    label: "보강",
    dot: "bg-blue-500",
    badge: "bg-blue-100 text-blue-700",
    button: "bg-blue-500 text-white border-blue-500",
  },
};

export const ATTENDANCE_ORDER: AttendanceStatus[] = [
  "present",
  "late",
  "absent",
  "early_leave",
  "makeup",
];

// Asia/Seoul 기준 오늘 날짜 (YYYY-MM-DD)
export function todayInSeoul(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
