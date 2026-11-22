export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function currentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

export function monthBounds(monthKey: string): { from: string; to: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  return { from: toISODate(start), to: toISODate(end) };
}

export function formatDisplayDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isInRange(isoDate: string, from?: string, to?: string): boolean {
  if (from && isoDate < from) return false;
  if (to && isoDate > to) return false;
  return true;
}

export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function getMonthParts(monthKey: string): { year: string; monthShort: string; monthNumber: number } {
  const [yearNum, monthNum] = monthKey.split('-').map(Number);
  const monthShort = MONTH_NAMES_SHORT[(monthNum || 1) - 1] ?? 'Jan';
  return { year: String(yearNum || new Date().getFullYear()), monthShort, monthNumber: monthNum || 1 };
}

