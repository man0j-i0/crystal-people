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

type MarkerShape = "circle" | "square" | "triangle";

/**
 * Three dimensions are plotted on one 1–5 axis, so identical scores sit on
 * exactly the same pixels. Colour alone cannot separate them — the top line
 * simply hides the ones underneath. Each series therefore carries three
 * redundant encodings: hue, dash pattern and marker shape. Where lines
 * coincide, the dash gaps let the series underneath show through.
 */
const SERIES: ReadonlyArray<{
  key: "outputQuality" | "attendance" | "teamwork";
  colour: string;
  dash?: string;
  marker: MarkerShape;
}> = [
  { key: "outputQuality", colour: "var(--color-chart-quality)", marker: "circle" },
  {
    key: "attendance",
    colour: "var(--color-chart-attendance)",
    dash: "6 3",
    marker: "square",
  },
  {
    key: "teamwork",
    colour: "var(--color-chart-teamwork)",
    dash: "2 3",
    marker: "triangle",
  },
];

/** Marker path for one data point, drawn in the series colour. */
function Marker({
  cx,
  cy,
  shape,
  colour,
  size = 3.2,
}: {
  cx?: number;
  cy?: number;
  shape: MarkerShape;
  colour: string;
  size?: number;
}) {
  if (cx == null || cy == null) return null;

  const common = {
    fill: "var(--color-surface)",
    stroke: colour,
    strokeWidth: 1.75,
  };

  if (shape === "square") {
    const s = size * 1.75;
    return <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} {...common} />;
  }
  if (shape === "triangle") {
    const s = size * 2.1;
    const points = `${cx},${cy - s * 0.6} ${cx + s * 0.55},${cy + s * 0.45} ${
      cx - s * 0.55
    },${cy + s * 0.45}`;
    return <polygon points={points} {...common} />;
  }
  return <circle cx={cx} cy={cy} r={size} {...common} />;
}

/** Legend swatch that mirrors the line's dash pattern and marker. */
function LegendSwatch({
  colour,
  dash,
  shape,
}: {
  colour: string;
  dash?: string;
  shape: MarkerShape;
}) {
  return (
    <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden focusable="false">
      <line
        x1="1"
        y1="6"
        x2="25"
        y2="6"
        stroke={colour}
        strokeWidth="2"
        strokeDasharray={dash}
      />
      <Marker cx={13} cy={6} shape={shape} colour={colour} size={3} />
    </svg>
  );
}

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

/**
 * Scores are monthly observations, not a continuous signal. Straight segments
 * say "we measured here, and here"; a smoothed curve would invent intermediate
 * values and can overshoot the 1–5 range between points.
 */
const INTERPOLATION = "linear";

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
                stopColor="var(--color-chart-overall)"
                stopOpacity={0.18}
              />
              <stop
                offset="100%"
                stopColor="var(--color-chart-overall)"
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
            minTickGap={4}
          />
          <YAxis
            domain={[1, 5]}
            ticks={[1, 2, 3, 4, 5]}
            allowDecimals={false}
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
            type={INTERPOLATION}
            dataKey="overall"
            stroke="var(--color-chart-overall)"
            strokeWidth={2}
            fill="url(#cp-overall)"
            dot={<Marker shape="circle" colour="var(--color-chart-overall)" />}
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
              minTickGap={4}
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={AXIS.tick}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-line-strong)" }}
              content={<ChartTooltip labels={DIMENSION_LABELS} />}
            />
            {SERIES.map(({ key, colour, dash, marker }) => (
              <Line
                key={key}
                type={INTERPOLATION}
                dataKey={key}
                stroke={colour}
                strokeWidth={2}
                strokeDasharray={dash}
                dot={<Marker shape={marker} colour={colour} />}
                activeDot={{ r: 4.5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend in HTML so it inherits the product's type scale, and so each
          entry shows the line style and marker rather than a colour chip. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 pl-2">
        {SERIES.map(({ key, colour, dash, marker }) => (
          <li
            key={key}
            className="flex items-center gap-1.5 text-[12px] text-ink-500"
          >
            <LegendSwatch colour={colour} dash={dash} shape={marker} />
            {DIMENSION_LABELS[key]}
          </li>
        ))}
      </ul>
    </div>
  );
}
