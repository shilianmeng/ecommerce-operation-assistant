"use client";

import { useMemo, useState } from "react";

import { buildTrendPeriods, hasOverlappingPeriods } from "@/lib/performance-trend";
import type { PerformanceRecord } from "@/types";

import { PeriodChart } from "./period-chart";

const PRIMARY = "#4f46e5";
const SECONDARY = "#0d9488";
const RANGES = [6, 12] as const;

const compact = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });

function money(value: number | null): string {
  return value === null
    ? "未填写"
    : `¥${value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function moneyTick(value: number): string {
  return value >= 10000 ? `${compact.format(value / 10000)}万` : compact.format(value);
}
function percent(value: number | null): string {
  return value === null ? "未填写" : `${(value * 100).toFixed(2)}%`;
}
function percentTick(value: number): string {
  return `${Number((value * 100).toFixed(2))}%`;
}
function decimal(value: number | null): string {
  return value === null ? "未填写" : value.toFixed(2);
}

/** 商品「复盘」页签的经营趋势。金额、ROI、比率量纲不同，分三张图，不共用双坐标轴。 */
export function PerformanceTrendPanel({ records }: { records: PerformanceRecord[] }) {
  const all = useMemo(() => buildTrendPeriods(records), [records]);
  const [range, setRange] = useState<number>(6);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const periods = range > 0 ? all.slice(-range) : all;
  const hasDemo = periods.some((period) => period.isDemo);

  if (all.length < 2) {
    return (
      <section className="mb-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
        <h2 className="text-sm font-semibold text-slate-950">经营趋势{hasDemo ? " · 含演示数据" : ""}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {all.length === 1
            ? "现在只有 1 期有效数据，再录入 1 期就能看趋势。"
            : records.length > 0
              ? "已有的经营数据没有填曝光、点击、花费或成交额，补上至少 2 期后显示趋势。"
              : "录入至少 2 期经营数据后显示趋势。"}
        </p>
      </section>
    );
  }

  const acrossYears = periods[0].end.slice(0, 4) !== periods[periods.length - 1].end.slice(0, 4);
  const labels = periods.map((period) => period.end.slice(acrossYears ? 2 : 5));
  const titles = periods.map((period) => `${period.start} 至 ${period.end}${period.isDemo ? "（含演示数据）" : ""}`);
  const shared = { labels, tooltipTitles: titles, activeIndex, onActiveIndexChange: setActiveIndex };
  const options = [...RANGES.filter((size) => size < all.length), 0];

  return (
    <section className="mb-5 rounded-md border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">经营趋势{hasDemo ? <span className="ml-2 rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">含演示数据</span> : null}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {periods[0].start} 至 {periods[periods.length - 1].end}，共 {periods.length} 期，横轴是每期的结束日期
          </p>
        </div>
        {options.length > 1 ? (
          <div className="flex gap-1" role="group" aria-label="显示期数">
            {options.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={range === size}
                onClick={() => {
                  setRange(size);
                  setActiveIndex(null);
                }}
                className={`h-8 rounded-md border px-2.5 text-xs font-medium ${
                  range === size
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {size === 0 ? `全部 ${all.length} 期` : `近 ${size} 期`}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {hasDemo ? <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">当前范围含编造的演示数字，不能代表真实经营业绩。数据表中已逐期标记。</p> : null}

      {hasOverlappingPeriods(periods) ? (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          有些周期的日期互相重叠（例如同时录了周数据和月数据），前后两期不能直接比较。
        </p>
      ) : null}

      <div className="mt-4 grid gap-6">
        <PeriodChart
          {...shared}
          kind="column"
          title="花费与成交额"
          note="单位：元"
          series={[
            { name: "花费", color: SECONDARY, values: periods.map((period) => period.spend) },
            { name: "成交额", color: PRIMARY, values: periods.map((period) => period.revenue) },
          ]}
          formatValue={money}
          formatTick={moneyTick}
        />
        <div className="grid gap-6 xl:grid-cols-2">
          <PeriodChart
            {...shared}
            kind="line"
            title="ROI"
            note="成交额 ÷ 花费"
            series={[{ name: "ROI", color: PRIMARY, values: periods.map((period) => period.roi) }]}
            formatValue={decimal}
            formatTick={(value) => String(value)}
          />
          <PeriodChart
            {...shared}
            kind="line"
            title="点击率与转化率"
            series={[
              { name: "点击率", color: SECONDARY, values: periods.map((period) => period.ctr) },
              { name: "转化率", color: PRIMARY, values: periods.map((period) => period.conversionRate) },
            ]}
            formatValue={percent}
            formatTick={percentTick}
          />
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer text-xs font-medium text-slate-600 hover:text-slate-900">
          查看数据表
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs tabular-nums">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {["周期", "记录数", "花费", "成交额", "ROI", "点击率", "转化率"].map((name) => (
                  <th key={name} scope="col" className="px-3 py-2 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[...periods].reverse().map((period) => (
                <tr key={period.key}>
                  <td className="whitespace-nowrap px-3 py-2">
                    {period.start} 至 {period.end}
                    {period.isDemo ? <span className="ml-2 text-amber-700">含演示数据</span> : null}
                  </td>
                  <td className="px-3 py-2">{period.recordCount}</td>
                  <td className="px-3 py-2">{money(period.spend)}</td>
                  <td className="px-3 py-2">{money(period.revenue)}</td>
                  <td className="px-3 py-2">{decimal(period.roi)}</td>
                  <td className="px-3 py-2">{percent(period.ctr)}</td>
                  <td className="px-3 py-2">{percent(period.conversionRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          起止日期相同的记录合并成一期：金额相加，ROI、点击率和转化率用合计重新计算。
        </p>
      </details>
    </section>
  );
}
