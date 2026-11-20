export function bangkokTime(date: Date, withSeconds = false) {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: false,
  }).format(date);
}

export function bangkokDate(date: Date) {
  return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function queueTime(value: string) {
  if (!value) return "--:--";
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value)) return value.slice(11, 16);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "--:--" : bangkokTime(parsed);
}
