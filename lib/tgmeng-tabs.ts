import type { Board, HotItem } from "./types";
import fallbacks from "./tab-fallbacks.json";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const TTL = 3 * 60_000;
const CATALOG_TTL = 10 * 60_000;
const LIMIT = 20;
const CONCURRENCY = 8;

const TABS: { id: string; slug: string }[] = [
  { id: "ai", slug: "ai" },
  { id: "side", slug: "sideline" },
  { id: "deals", slug: "wool" },
  { id: "media", slug: "media" },
  { id: "life", slug: "life" },
  { id: "community", slug: "community" },
  { id: "finance", slug: "finance" },
  { id: "stock", slug: "stock" },
  { id: "futures", slug: "futures" },
  { id: "sports", slug: "sports" },
  { id: "auto", slug: "car" },
  { id: "tech", slug: "technology" },
  { id: "edu", slug: "education" },
  { id: "design", slug: "design" },
  { id: "video", slug: "audiovideo" },
  { id: "game", slug: "game" },
  { id: "health", slug: "health" },
  { id: "tv", slug: "tv" },
];

const SLUG_CATEGORY = Object.fromEntries(TABS.map((tab) => [tab.slug, tab.id]));

type SnapItem = {
  title?: string;
  url?: string;
  hotScore?: string | number;
  commentCount?: string | number;
  showTime?: string;
  author?: string;
  publishTime?: string;
  desc?: string;
};

type SnapPlatform = {
  platform?: { path?: string; platform?: string };
  items?: SnapItem[];
};

type CatalogEntry = { path: string; name: string; items: HotItem[] | null };

const platformCache = new Map<string, { at: number; name: string; items: HotItem[] }>();
const catalogCache = new Map<string, { at: number; entries: CatalogEntry[] }>();

function tabById(id: string) {
  return TABS.find((tab) => tab.id === id);
}

export function isTabCategory(id: string) {
  return TABS.some((tab) => tab.id === id);
}

export function tabBoardId(category: string, remotePath: string) {
  const path = remotePath.replace(/^\//, "");
  return category === "stock" ? `stock/${path}` : path;
}

export function parseTabBoardId(id: string): { category: string; path: string } | null {
  if (id.startsWith("stock/")) return { category: "stock", path: `/${id.slice("stock/".length)}` };
  const slug = id.split("/")[0] ?? "";
  const category = SLUG_CATEGORY[slug];
  if (!category || category === "stock") return null;
  return { category, path: `/${id}` };
}

async function requestJson<T>(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`请求失败 ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function mapPool<T, R>(list: T[], limit: number, task: (item: T) => Promise<R>) {
  const results = new Array<R>(list.length);
  let cursor = 0;
  async function worker() {
    while (cursor < list.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(list[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, () => worker()));
  return results;
}

function colorFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return `hsl(${hash % 360} 58% 42%)`;
}

function markFor(name: string) {
  const compact = name.replace(/[·\s]/g, "");
  if (/[\u4e00-\u9fff]/.test(compact)) return [...compact][0] ?? "榜";
  return name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "榜";
}

function externalUrl(url?: string) {
  if (!url || !url.startsWith("http")) return "";
  try {
    const host = new URL(url).hostname;
    if (host === "tgmeng.com" || host.endsWith(".tgmeng.com")) return "";
    return url;
  } catch {
    return "";
  }
}

function readScore(raw: unknown): { hot?: number; label?: string } {
  if (raw == null) return {};
  const text = String(raw).trim();
  if (!text || text === "0") return {};
  if (/[^\d.]/.test(text)) return { label: text };
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) return {};
  if (value >= 1_000_000_000) return {};
  return { hot: value };
}

function toItems(list: SnapItem[]) {
  return list
    .map((item) => {
      const title = (item.title ?? "").trim();
      const score = readScore(item.hotScore);
      const comments = Number(item.commentCount);
      const hot = score.hot ?? (Number.isFinite(comments) && comments > 0 ? comments : undefined);
      const label = score.label || (!hot && item.showTime ? item.showTime : undefined);
      const desc = [item.desc, item.author, item.publishTime].map((part) => part?.trim()).filter(Boolean).join(" · ");
      return {
        title,
        url: externalUrl(item.url),
        hot,
        label,
        desc: desc || undefined,
      } satisfies HotItem;
    })
    .filter((item) => item.title)
    .slice(0, LIMIT);
}

function homeOf(items: HotItem[]) {
  const url = items.find((item) => item.url.startsWith("http"))?.url;
  if (!url) return "";
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

async function loadPlatform(path: string, force = false) {
  const cached = platformCache.get(path);
  if (!force && cached && Date.now() - cached.at < TTL) return cached;
  const data = await requestJson<{ platforms?: SnapPlatform[]; platform?: { platform?: string } }>(
    `https://tgmeng.com/api/page-snapshot?path=${encodeURIComponent(path)}`,
  );
  const block = data.platforms?.[0];
  const name = block?.platform?.platform?.trim() || data.platform?.platform?.trim() || path.split("/").filter(Boolean).at(-1) || path;
  const items = toItems(block?.items ?? []);
  const entry = { at: Date.now(), name, items };
  if (items.length > 0) platformCache.set(path, entry);
  return entry;
}

async function listEntries(category: string, force = false): Promise<CatalogEntry[]> {
  const tab = tabById(category);
  if (!tab) return [];
  const cached = catalogCache.get(category);
  if (!force && cached && Date.now() - cached.at < CATALOG_TTL) return cached.entries;

  const fallback = ((fallbacks as Record<string, string[]>)[category] ?? []).map((path) => ({
    path,
    name: "",
    items: null as HotItem[] | null,
  }));

  try {
    const data = await requestJson<{ platforms?: SnapPlatform[]; remainingPlatformPaths?: string[] }>(
      `https://tgmeng.com/api/page-snapshot?path=${encodeURIComponent(`/${tab.slug}`)}`,
    );
    const seen = new Set<string>();
    const entries: CatalogEntry[] = [];
    for (const block of data.platforms ?? []) {
      const path = block.platform?.path?.trim() || "";
      if (!path || seen.has(path)) continue;
      seen.add(path);
      const items = toItems(block.items ?? []);
      entries.push({ path, name: block.platform?.platform?.trim() || "", items: items.length > 0 ? items : null });
    }
    for (const path of data.remainingPlatformPaths ?? []) {
      if (!path || seen.has(path)) continue;
      seen.add(path);
      entries.push({ path, name: "", items: null });
    }
    if (entries.length > 0) {
      catalogCache.set(category, { at: Date.now(), entries });
      return entries;
    }
  } catch (error) {
    console.error(`[hot] ${category} catalog`, error instanceof Error ? error.message : error);
  }
  return fallback;
}

function toBoard(category: string, path: string, name: string, items: HotItem[], error?: string): Board {
  const title = name || path.split("/").filter(Boolean).at(-1) || "热榜";
  return {
    id: tabBoardId(category, path),
    name: title,
    category,
    home: homeOf(items),
    color: colorFor(path),
    mark: markFor(title),
    updatedAt: Date.now(),
    items,
    error,
  };
}

export async function getTabBoard(id: string, force = false): Promise<Board | null> {
  const parsed = parseTabBoardId(id);
  if (!parsed) return null;
  try {
    const loaded = await loadPlatform(parsed.path, force);
    if (loaded.items.length === 0) throw new Error("暂时没有榜单数据");
    return toBoard(parsed.category, parsed.path, loaded.name, loaded.items);
  } catch (error) {
    const cached = platformCache.get(parsed.path);
    if (cached) return toBoard(parsed.category, parsed.path, cached.name, cached.items);
    const message = error instanceof Error && error.name === "AbortError" ? "源站超时" : "暂时拉取失败";
    console.error(`[hot] ${id}`, error instanceof Error ? error.message : error);
    return toBoard(parsed.category, parsed.path, "", [], message);
  }
}

export async function getTabBoards(category: string, force = false) {
  const entries = await listEntries(category, force);
  return mapPool(entries, CONCURRENCY, async (entry) => {
    if (!force && entry.items && entry.items.length > 0) {
      return toBoard(category, entry.path, entry.name, entry.items);
    }
    try {
      const loaded = await loadPlatform(entry.path, force);
      const items = loaded.items.length > 0 ? loaded.items : entry.items ?? [];
      if (items.length === 0) throw new Error("暂时没有榜单数据");
      return toBoard(category, entry.path, loaded.name || entry.name, items);
    } catch (error) {
      const cached = platformCache.get(entry.path);
      if (cached?.items.length) return toBoard(category, entry.path, cached.name || entry.name, cached.items);
      const message =
        error instanceof Error && error.name === "AbortError"
          ? "源站超时"
          : error instanceof Error && error.message === "暂时没有榜单数据"
            ? error.message
            : "暂时拉取失败";
      return toBoard(category, entry.path, entry.name, entry.items ?? [], message);
    }
  });
}
