"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

type Bucket = {
  total: number;
  categories: Record<string, number>;
};

type ClickStats = Bucket & {
  today: string;
  days: Record<string, Bucket>;
};

const PALETTE = [
  "#3b82f6",
  "#fb923c",
  "#f472b6",
  "#34d399",
  "#facc15",
  "#a78bfa",
  "#22d3ee",
  "#f87171",
  "#84cc16",
  "#60a5fa",
  "#fb7185",
  "#2dd4bf",
  "#e879f9",
  "#fbbf24",
  "#818cf8",
  "#4ade80",
  "#38bdf8",
  "#fdba74",
  "#c084fc",
  "#f9a8d4",
  "#94a3b8",
];

function shiftDay(key: string, delta: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function dayRange(end: string, count: number) {
  return Array.from({ length: count }, (_, index) => shiftDay(end, index - count + 1));
}

function formatCount(value: number) {
  return value.toLocaleString("zh-CN");
}

function shortDay(key: string) {
  return key.slice(5).replace("-", "/");
}

export function AnalyticsPage() {
  const [stats, setStats] = useState<ClickStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/clicks", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("加载失败");
        setStats((await response.json()) as ClickStats);
        setError("");
      } catch (reason) {
        if (controller.signal.aborted || (reason instanceof DOMException && reason.name === "AbortError")) return;
        setError("点击数据加载失败");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const model = useMemo(() => (stats ? buildModel(stats, stats.today) : null), [stats]);

  return (
    <div className="min-h-screen bg-[#212830] text-[#d1d7e0]">
      <header className="fixed inset-x-0 top-0 z-30 h-16 border-b border-white/5 bg-[#212830]">
        <div className="mx-auto flex h-full max-w-[1100px] items-center gap-4 px-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="返回酸橘子首页">
            <LogoMark />
            <span className="text-[22px] font-semibold tracking-wide text-white">酸</span>
            <span className="text-[22px] font-semibold tracking-wide text-[#fb923c]">橘子</span>
          </Link>
          <span className="text-[15px] text-[#fb923c]">数据分析</span>
          <Link href="/donation" className="ml-auto text-sm text-[#fb923c] hover:text-white">
            支持
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 pt-24 pb-16 md:px-6">
        <h1 className="text-2xl font-semibold text-white">点击分析</h1>
        <p className="mt-2 text-sm text-[#9aa6b5]">统计分类点击。打开首页计一次新闻，之后每次切换分类都会累加。日期按北京时间计算。</p>

        {error ? <p className="mt-8 text-[#fca5a5]">{error}</p> : null}
        {!stats && !error ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        ) : null}

        {model ? (
          <div className="mt-6 grid gap-4">
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="总点击" value={model.total} hint={model.leader ? `最多的是${model.leader}` : "还没有分类点击"} />
              <Metric label="今日点击" value={model.todayTotal} hint={shortDay(model.today)} />
              <Metric label="昨日点击" value={model.yesterdayTotal} hint={shortDay(shiftDay(model.today, -1))} />
              <Metric label="近 7 日" value={model.weekTotal} hint={`日均 ${formatCount(model.weekAverage)}`} />
            </section>

            <section className="rounded-xl bg-[#2e3641] p-4 md:p-5">
              <h2 className="text-base font-semibold text-white">每日点击</h2>
              <p className="mt-1 text-sm text-[#9aa6b5]">最近 14 天的总点击。{model.busiest ? `最高是 ${model.busiest.label}，${formatCount(model.busiest.value)} 次。` : ""}</p>
              <ColumnChart points={model.daily} />
            </section>

            <section className="rounded-xl bg-[#2e3641] p-4 md:p-5">
              <h2 className="text-base font-semibold text-white">分类点击</h2>
              <p className="mt-1 text-sm text-[#9aa6b5]">各分类累计点击，条形长度按最高的分类计算。</p>
              <div className="mt-4 grid gap-2.5">
                {model.categories.map((item) => (
                  <div key={item.id} className="grid grid-cols-[5.25rem_1fr_auto] items-center gap-3">
                    <span className="text-sm whitespace-nowrap">{item.label}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/5" aria-hidden>
                      <div className="h-full rounded-full" style={{ width: `${item.width}%`, background: item.color }} />
                    </div>
                    <span className="min-w-[4.75rem] text-right text-sm tabular-nums text-[#fca5a5]">
                      {formatCount(item.count)}
                      <span className="ml-1.5 text-[#9aa6b5]">{item.share}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl bg-[#2e3641] p-4 md:p-5">
              <h2 className="text-base font-semibold text-white">近 7 日分类构成</h2>
              <p className="mt-1 text-sm text-[#9aa6b5]">每一天里，各分类点击所占的比例。</p>
              <div className="mt-4 grid gap-3">
                {model.stacked.map((day) => (
                  <div key={day.key} className="grid grid-cols-[3.25rem_1fr_2.5rem] items-center gap-3">
                    <span className="text-sm text-[#9aa6b5]">{day.label}</span>
                    <div className="flex h-3 overflow-hidden rounded-full bg-white/5" aria-label={`${day.label} 点击 ${day.total}`}>
                      {day.segments.map((segment) => (
                        <span
                          key={segment.id}
                          title={`${segment.label} ${segment.count}`}
                          style={{ width: `${segment.width}%`, background: segment.color }}
                        />
                      ))}
                    </div>
                    <span className="text-right text-sm tabular-nums">{formatCount(day.total)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">
                {model.legend.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1.5 text-xs text-[#9aa6b5]">
                    <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                    {item.label}
                  </span>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
}

function buildModel(stats: ClickStats | null, today: string) {
  if (!stats) return null;
  const dailyKeys = dayRange(today, 14);
  const daily = dailyKeys.map((key) => ({
    key,
    label: shortDay(key),
    value: stats.days[key]?.total ?? 0,
  }));
  const week = dayRange(today, 7);
  const weekTotal = week.reduce((sum, key) => sum + (stats.days[key]?.total ?? 0), 0);
  const maxCategory = Math.max(1, ...CATEGORIES.map((item) => stats.categories[item.id] ?? 0));
  const categories = CATEGORIES.map((item, index) => {
    const count = stats.categories[item.id] ?? 0;
    return {
      id: item.id,
      label: item.label,
      count,
      color: PALETTE[index % PALETTE.length],
      width: Math.round((count / maxCategory) * 100),
      share: stats.total > 0 ? `${Math.round((count / stats.total) * 100)}%` : "0%",
    };
  }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "zh-CN"));

  const active = categories.filter((item) => item.count > 0);
  const stacked = week.map((key) => {
    const bucket = stats.days[key];
    const total = bucket?.total ?? 0;
    const segments = CATEGORIES.map((item, index) => ({
      id: item.id,
      label: item.label,
      count: bucket?.categories[item.id] ?? 0,
      color: PALETTE[index % PALETTE.length],
      width: 0,
    }))
      .filter((item) => item.count > 0)
      .map((item) => ({ ...item, width: total > 0 ? (item.count / total) * 100 : 0 }));
    return { key, label: shortDay(key), total, segments };
  });
  const busiest = [...daily].sort((a, b) => b.value - a.value)[0];

  return {
    total: stats.total,
    today,
    todayTotal: stats.days[today]?.total ?? 0,
    yesterdayTotal: stats.days[shiftDay(today, -1)]?.total ?? 0,
    weekTotal,
    weekAverage: Math.round(weekTotal / 7),
    leader: active[0]?.label ?? "",
    busiest: busiest && busiest.value > 0 ? busiest : null,
    daily,
    categories,
    stacked,
    legend: active,
  };
}

function Metric({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <article className="rounded-xl bg-[#2e3641] px-4 py-4">
      <p className="text-sm text-[#9aa6b5]">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-white">{formatCount(value)}</p>
      <p className="mt-1 text-xs text-[#9aa6b5]">{hint}</p>
    </article>
  );
}

function ColumnChart({ points }: { points: { key: string; label: string; value: number }[] }) {
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = 720;
  const height = 240;
  const pad = { left: 8, right: 8, top: 22, bottom: 28 };
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const gap = 10;
  const barWidth = (innerWidth - gap * (points.length - 1)) / points.length;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="最近 14 天点击柱状图" className="mt-4 w-full">
      {points.map((point, index) => {
        const barHeight = point.value === 0 ? 0 : Math.max(4, (point.value / max) * innerHeight);
        const x = pad.left + index * (barWidth + gap);
        const y = pad.top + innerHeight - barHeight;
        return (
          <g key={point.key}>
            {point.value > 0 ? (
              <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fill="#d1d7e0" fontSize="11">
                {point.value}
              </text>
            ) : null}
            <rect x={x} y={y} width={barWidth} height={barHeight} rx="4" fill={index === points.length - 1 ? "#fb923c" : "#3b82f6"} />
            <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" fill="#9aa6b5" fontSize="11">
              {point.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LogoMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
      <path
        d="M8 16c0-4 2.8-7 6.4-7 2.4 0 4.2 1.2 5.6 3.2C21.4 10.2 23.2 9 25.6 9 29.2 9 32 12 32 16s-2.8 7-6.4 7c-2.4 0-4.2-1.2-5.6-3.2C18.6 21.8 16.8 23 14.4 23 10.8 23 8 20 8 16Z"
        fill="none"
        stroke="white"
        strokeWidth="2.1"
        transform="translate(-4 0)"
      />
    </svg>
  );
}
