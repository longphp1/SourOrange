import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CATEGORIES } from "./categories";

export type ClickBucket = {
  total: number;
  categories: Record<string, number>;
};

export type ClickStats = ClickBucket & {
  days: Record<string, ClickBucket>;
};

const file = path.join(process.cwd(), "data", "clicks.json");
const DAY_LIMIT = 120;

function emptyBucket(): ClickBucket {
  return {
    total: 0,
    categories: Object.fromEntries(CATEGORIES.map((item) => [item.id, 0])),
  };
}

function empty(): ClickStats {
  return { ...emptyBucket(), days: {} };
}

export function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function readBucket(raw: unknown): ClickBucket {
  const bucket = emptyBucket();
  if (!raw || typeof raw !== "object") return bucket;
  const categories = (raw as { categories?: unknown }).categories;
  if (!categories || typeof categories !== "object") return bucket;
  for (const item of CATEGORIES) {
    const value = Number((categories as Record<string, unknown>)[item.id]);
    bucket.categories[item.id] = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }
  bucket.total = CATEGORIES.reduce((sum, item) => sum + bucket.categories[item.id], 0);
  return bucket;
}

function normalize(raw: unknown): ClickStats {
  const stats = empty();
  const bucket = readBucket(raw);
  stats.total = bucket.total;
  stats.categories = bucket.categories;
  const days = raw && typeof raw === "object" && "days" in raw ? (raw as { days?: unknown }).days : null;
  if (!days || typeof days !== "object") return stats;
  for (const [key, value] of Object.entries(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    stats.days[key] = readBucket(value);
  }
  return stats;
}

let chain: Promise<void> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>) {
  const run = chain.then(task, task);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readStats() {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(await readFile(file, "utf8"));
  } catch {
    return empty();
  }
  const stats = normalize(parsed);
  const hadDays =
    parsed &&
    typeof parsed === "object" &&
    "days" in parsed &&
    parsed.days &&
    typeof parsed.days === "object" &&
    Object.keys(parsed.days as object).length > 0;
  if (!hadDays && stats.total > 0) {
    stats.days[todayKey()] = { total: stats.total, categories: { ...stats.categories } };
    await writeStats(stats);
  }
  return stats;
}

async function writeStats(stats: ClickStats) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(stats, null, 2)}\n`);
}

function trimDays(days: Record<string, ClickBucket>) {
  const keys = Object.keys(days).sort();
  for (const key of keys.slice(0, Math.max(0, keys.length - DAY_LIMIT))) delete days[key];
}

export function getClickStats() {
  return enqueue(() => readStats());
}

export function recordClick(category: string) {
  if (!CATEGORIES.some((item) => item.id === category)) return Promise.reject(new Error("未知分类"));
  return enqueue(async () => {
    const stats = await readStats();
    const day = todayKey();
    const bucket = stats.days[day] ?? emptyBucket();
    bucket.categories[category] += 1;
    bucket.total += 1;
    stats.days[day] = bucket;
    stats.categories[category] += 1;
    stats.total += 1;
    trimDays(stats.days);
    await writeStats(stats);
    return stats;
  });
}
