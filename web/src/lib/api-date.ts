/**
 * 解析后端返回的时间。后端存的是 UTC，但 MySQL 读出来不带时区（如 2026-12-09T12:28:06），
 * 直接 new Date() 会被当成本地时间，显示差出整个时区，所以没带时区的一律按 UTC 处理。
 */
export function parseApiDate(value: string): Date {
  const hasTime = value.includes("T");
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasTime && !hasZone ? `${value}Z` : value);
}
