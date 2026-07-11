// 월간 캘린더 그리드 계산 (일요일 시작). 모든 날짜는 YYYY-MM-DD 문자열.
export type MonthGrid = {
  year: number;
  month: number; // 1-12
  weeks: (string | null)[][]; // null = 이전/다음 달 빈 칸
  prev: { year: number; month: number };
  next: { year: number; month: number };
};

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export function buildMonthGrid(year: number, month: number): MonthGrid {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = first.getUTCDay(); // 0=일
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${pad(month)}-${pad(d)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return {
    year,
    month,
    weeks,
    prev: month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 },
    next: month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 },
  };
}

export function monthRange(year: number, month: number): { start: string; end: string } {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(daysInMonth)}`,
  };
}

export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
