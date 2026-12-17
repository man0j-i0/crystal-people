"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DIMENSION_LABELS } from "@/lib/types";

export interface TrendPoint {
  month: string; // 'Jun 26'
  monthLong: string; // 'June 2026'
  outputQuality: number;
  attendance: number;
  teamwork: number;
  overall: number;
}

const AXIS = {
  stroke: "var(--color-line-strong)",
  tick: { fill: "var(--color-ink-400)", fontSize: 11 },
};

const SERIES = [
  { key: "outputQuality", colour: "var(--color-chart-quality)" },
  { key: "attendance", colour: "var(--color-chart-attendance)" },
  { key: "teamwork", colour: "var(--color-chart-teamwork)" },
] as const;

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: TrendPoint;
}

function ChartTooltip({
  active,
  payload,
  labels,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  labels: Record<string, string>;
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-pop">
      <p className="text-[12px] font-semibold text-ink-900">
        {point?.monthLong}
      </p>
      <ul className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <li
            key={String(item.dataKey)}
            className="flex items-center gap-2 text-[12px] text-ink-700"
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden
            />
            <span className="flex-1">{labels[String(item.dataKey)]}</span>
            <span className="font-semibold tabular-nums">
              {Number(item.value).toFixed(1)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Overall (mean of the three dimensions) over time. */
export function OverallTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
          <defs>
            <linearGradient id="cp-overall" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-chart-quality)"
                stopOpacity={0.22}
              />
              <stop
                offset="100%"
                stopColor="var(--color-chart-quality)"
                stopOpacity={0.01}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="var(--color-line)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            axisLine={{ stroke: AXIS.stroke }}
            tickLine={false}
            tick={AXIS.tick}
            tickMargin={8}
          />
          <YAxis
            domain={[1, 5]}
            ticks={[1, 2, 3, 4, 5]}
            axisLine={false}
            tickLine={false}
            tick={AXIS.tick}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "var(--color-line-strong)" }}
            content={<ChartTooltip labels={{ overall: "Overall" }} />}
          />
          <Area
            type="monotone"
            dataKey="overall"
            stroke="var(--color-chart-quality)"
            strokeWidth={2}
            fill="url(#cp-overall)"
            dot={{ r: 3, strokeWidth: 2, fill: "var(--color-surface)" }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** The three dimensions plotted together. */
export function DimensionTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="space-y-3">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid
              stroke="var(--color-line)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              axisLine={{ stroke: AXIS.stroke }}
              tickLine={false}
              tick={AXIS.tick}
              tickMargin={8}
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              axisLine={false}
              tickLine={false}
              tick={AXIS.tick}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-line-strong)" }}
              content={<ChartTooltip labels={DIMENSION_LABELS} />}
            />
            {SERIES.map(({ key, colour }) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={colour}
                strokeWidth={2}
                dot={{ r: 2.5, strokeWidth: 2, fill: "var(--color-surface)" }}
                activeDot={{ r: 4.5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend rendered in HTML so it inherits the product's type scale. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 pl-2">
        {SERIES.map(({ key, colour }) => (
          <li
            key={key}
            className="flex items-center gap-1.5 text-[12px] text-ink-500"
          >
            <span
              className="h-0.5 w-4 rounded-full"
              style={{ backgroundColor: colour }}
              aria-hidden
            />
            {DIMENSION_LABELS[key]}
          </li>
        ))}
      </ul>
    </div>
  );
}
