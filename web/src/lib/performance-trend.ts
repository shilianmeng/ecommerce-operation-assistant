import type { PerformanceRecord } from "@/types";

/** 趋势图的一个点：一个统计周期。没填的指标是 null，不当成 0。 */
export type TrendPeriod = {
  key: string;
  start: string;
  end: string;
  recordCount: number;
  isDemo: boolean;
  spend: number | null;
  revenue: number | null;
  roi: number | null;
  ctr: number | null;
  conversionRate: number | null;
};

export function isDemoPerformanceRecord(record: PerformanceRecord): boolean {
  return (record.notes ?? "").includes("演示数据");
}

/** 空字符串、null 和非数字都返回 null，和真实的 0 区分开。 */
function toNumber(value: string | number | null): number | null {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function sumKnown(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length > 0 ? known.reduce((total, value) => total + value, 0) : null;
}

/** 合计后再相除；只统计分子分母都填了的记录。单条记录缺原始数据时，用它自己存的比率。 */
function ratio(
  records: PerformanceRecord[],
  numerator: (record: PerformanceRecord) => number | null,
  denominator: (record: PerformanceRecord) => number | null,
  stored: (record: PerformanceRecord) => number | null,
): number | null {
  let top = 0;
  let bottom = 0;
  for (const record of records) {
    const a = numerator(record);
    const b = denominator(record);
    if (a === null || b === null) continue;
    top += a;
    bottom += b;
  }
  if (bottom > 0) return top / bottom;
  return records.length === 1 ? stored(records[0]) : null;
}

/** 起止日期相同的记录合并成一期，按时间排序；五项指标全没填的周期不进图。 */
export function buildTrendPeriods(records: PerformanceRecord[]): TrendPeriod[] {
  const groups = new Map<string, PerformanceRecord[]>();
  for (const record of records) {
    const key = `${record.period_start}_${record.period_end}`;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }

  return [...groups.entries()]
    .map(([key, group]) => ({
      key,
      start: group[0].period_start,
      end: group[0].period_end,
      recordCount: group.length,
      isDemo: group.some(isDemoPerformanceRecord),
      spend: sumKnown(group.map((record) => toNumber(record.spend))),
      revenue: sumKnown(group.map((record) => toNumber(record.revenue))),
      roi: ratio(group, (r) => toNumber(r.revenue), (r) => toNumber(r.spend), (r) => toNumber(r.roi)),
      ctr: ratio(group, (r) => r.clicks, (r) => r.impressions, (r) => toNumber(r.ctr)),
      conversionRate: ratio(group, (r) => r.conversions, (r) => r.clicks, (r) => toNumber(r.conversion_rate)),
    }))
    .filter((period) =>
      [period.spend, period.revenue, period.roi, period.ctr, period.conversionRate].some((value) => value !== null),
    )
    .sort((a, b) => a.end.localeCompare(b.end) || a.start.localeCompare(b.start));
}

/** 周期之间有没有日期重叠（例如同时录了周数据和月数据），有的话图上要提示。 */
export function hasOverlappingPeriods(periods: TrendPeriod[]): boolean {
  const byStart = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  let latestEnd = "";
  for (const period of byStart) {
    if (latestEnd && period.start < latestEnd) return true;
    if (period.end > latestEnd) latestEnd = period.end;
  }
  return false;
}
