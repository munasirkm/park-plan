export interface DateFormatOptions {
  locale?: string;
  timeZone?: string;
}

export function formatDateTime(iso: string, { locale, timeZone }: DateFormatOptions = {}): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
}

export function formatDateRange(
  from: string,
  until: string,
  options: DateFormatOptions = {},
): string {
  return `${formatDateTime(from, options)} → ${formatDateTime(until, options)}`;
}
