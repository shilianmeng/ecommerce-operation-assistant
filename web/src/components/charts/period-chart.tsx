"use client";

import { useEffect, useRef, useState } from "react";

export type ChartSeries = { name: string; color: string; values: Array<number | null> };

const HEIGHT = 200;
const MARGIN = { top: 18, right: 16, bottom: 26, left: 52 };

/** 取整齐的刻度：步长只用 1、2、2.5、5 乘以 10 的幂。 */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw * 0.999) ?? 10) * power;
  const count = Math.ceil(max / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, index) => Number((index * step).toPrecision(12)));
}

/** 柱子：顶端圆角，底边贴着基线。 */
function columnPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
}

/** 按周期展示的图，支持柱状和折线。没有数据的周期留空，不画成 0。 */
export function PeriodChart({
  kind,
  title,
  note,
  labels,
  tooltipTitles,
  series,
  formatValue,
  formatTick,
  activeIndex,
  onActiveIndexChange,
}: {
  kind: "column" | "line";
  title: string;
  note?: string;
  labels: string[];
  tooltipTitles: string[];
  series: ChartSeries[];
  formatValue: (value: number | null) => string;
  formatTick: (value: number) => string;
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver((entries) => setWidth(Math.floor(entries[0].contentRect.width)));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const count = labels.length;
  const known = series.flatMap((item) => item.values.filter((value): value is number => value !== null));
  const hasData = known.length > 0;
  const ticks = niceTicks(Math.max(...known, 0));
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = count > 0 ? plotWidth / count : 0;
  const centerX = (index: number) => MARGIN.left + band * (index + 0.5);
  const scaleY = (value: number) => MARGIN.top + plotHeight * (1 - Math.max(0, value) / top);

  const labelWidth = Math.max(...labels.map((label) => label.length), 1) * 7 + 12;
  const labelStep = band > 0 ? Math.max(1, Math.ceil(labelWidth / band)) : 1;
  const barWidth = Math.max(1, Math.min(24, (band * 0.7 - 2 * (series.length - 1)) / series.length));
  const groupWidth = barWidth * series.length + 2 * (series.length - 1);
  const active = activeIndex !== null && activeIndex < count ? activeIndex : null;

  function selectAt(clientX: number, target: SVGSVGElement) {
    if (band <= 0) return;
    const x = clientX - target.getBoundingClientRect().left - MARGIN.left;
    onActiveIndexChange(Math.min(count - 1, Math.max(0, Math.floor(x / band))));
    setEngaged(true);
  }

  function clear() {
    setEngaged(false);
    onActiveIndexChange(null);
  }

  return (
    <figure className="min-w-0">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-sm font-medium text-slate-900">
          {title}
          {note ? <span className="ml-2 text-xs font-normal text-slate-500">{note}</span> : null}
        </span>
        {series.length > 1 ? (
          <span className="flex gap-3 text-xs text-slate-600">
            {series.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <span
                  className={kind === "line" ? "h-0.5 w-3.5 rounded-full" : "h-2.5 w-2.5 rounded-sm"}
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                {item.name}
              </span>
            ))}
          </span>
        ) : null}
      </figcaption>

      <div ref={boxRef} className="relative mt-2" style={{ height: HEIGHT }}>
        {!hasData ? (
          <p className="flex h-full items-center justify-center rounded-md bg-slate-50 text-sm text-slate-500">
            这几期没有填写相关数据
          </p>
        ) : width > 0 ? (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${title}，共 ${count} 期。左右方向键逐期查看，完整数字见下方数据表。`}
            tabIndex={0}
            className="block touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            onPointerMove={(event) => selectAt(event.clientX, event.currentTarget)}
            onPointerDown={(event) => selectAt(event.clientX, event.currentTarget)}
            onPointerLeave={(event) => {
              // 手指抬起也会触发离开；触屏上保留选中的这一期，点别处再消失。
              if (event.pointerType === "mouse") clear();
            }}
            onFocus={() => {
              setEngaged(true);
              if (active === null) onActiveIndexChange(count - 1);
            }}
            onBlur={clear}
            onKeyDown={(event) => {
              if (event.key === "Escape") clear();
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const next = (active ?? count - 1) + (event.key === "ArrowLeft" ? -1 : 1);
              onActiveIndexChange(Math.min(count - 1, Math.max(0, next)));
              setEngaged(true);
            }}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={scaleY(tick)}
                  y2={scaleY(tick)}
                  stroke={tick === 0 ? "#cbd5e1" : "#e2e8f0"}
                />
                <text x={MARGIN.left - 8} y={scaleY(tick) + 4} textAnchor="end" fontSize={11} fill="#64748b">
                  {formatTick(tick)}
                </text>
              </g>
            ))}

            {labels.map((label, index) =>
              (count - 1 - index) % labelStep === 0 ? (
                <text
                  key={tooltipTitles[index]}
                  x={centerX(index)}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  fontSize={11}
                  fill="#64748b"
                >
                  {label}
                </text>
              ) : null,
            )}

            {active !== null ? (
              kind === "line" ? (
                <line
                  x1={centerX(active)}
                  x2={centerX(active)}
                  y1={MARGIN.top}
                  y2={MARGIN.top + plotHeight}
                  stroke="#94a3b8"
                />
              ) : (
                <rect
                  x={MARGIN.left + band * active}
                  y={MARGIN.top}
                  width={band}
                  height={plotHeight}
                  fill="#f1f5f9"
                />
              )
            ) : null}

            {series.map((item, seriesIndex) =>
              kind === "column" ? (
                <g key={item.name} fill={item.color}>
                  {item.values.map((value, index) =>
                    value !== null && value > 0 ? (
                      <path
                        key={tooltipTitles[index]}
                        d={columnPath(
                          centerX(index) - groupWidth / 2 + seriesIndex * (barWidth + 2),
                          scaleY(value),
                          barWidth,
                          scaleY(0) - scaleY(value),
                        )}
                      />
                    ) : null,
                  )}
                </g>
              ) : (
                <LineSeries
                  key={item.name}
                  item={item}
                  active={active}
                  centerX={centerX}
                  scaleY={scaleY}
                  endLabel={series.length === 1 ? formatValue : undefined}
                />
              ),
            )}
          </svg>
        ) : null}

        {hasData && engaged && active !== null && width > 0 ? (
          <div
            className="pointer-events-none absolute top-1 z-10 w-max max-w-56 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
            style={
              centerX(active) > width / 2
                ? { right: width - centerX(active) + 12 }
                : { left: centerX(active) + 12 }
            }
          >
            <p className="text-slate-500">{tooltipTitles[active]}</p>
            {series.map((item) => (
              <p key={item.name} className="mt-1 flex items-center gap-2">
                <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
                <strong className="font-semibold text-slate-950">{formatValue(item.values[active])}</strong>
                <span className="text-slate-500">{item.name}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </figure>
  );
}

/** 一条折线：遇到缺数据的周期断开，期数少时每期都画点。 */
function LineSeries({
  item,
  active,
  centerX,
  scaleY,
  endLabel,
}: {
  item: ChartSeries;
  active: number | null;
  centerX: (index: number) => number;
  scaleY: (value: number) => number;
  endLabel?: (value: number | null) => string;
}) {
  const points = item.values.flatMap((value, index) => (value === null ? [] : [{ index, value }]));
  const path = points
    .map(({ index, value }) => {
      const connected = index > 0 && item.values[index - 1] !== null;
      return `${connected ? "L" : "M"}${centerX(index)},${scaleY(value)}`;
    })
    .join("");
  const last = points[points.length - 1];

  return (
    <g>
      <path d={path} fill="none" stroke={item.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map(({ index, value }) => {
        const isolated = (item.values[index - 1] ?? null) === null && (item.values[index + 1] ?? null) === null;
        if (item.values.length > 12 && !isolated && index !== last.index && index !== active) return null;
        return (
          <circle
            key={index}
            cx={centerX(index)}
            cy={scaleY(value)}
            r={index === active ? 5 : 4}
            fill={item.color}
            stroke="#ffffff"
            strokeWidth={2}
          />
        );
      })}
      {endLabel && last ? (
        <text
          x={centerX(last.index)}
          y={scaleY(last.value) - 9}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          fill="#0f172a"
        >
          {endLabel(last.value)}
        </text>
      ) : null}
    </g>
  );
}
