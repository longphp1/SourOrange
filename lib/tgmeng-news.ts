import type { Board, HotItem } from "./types";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const BOARD_TTL = 3 * 60_000;
const CATALOG_TTL = 10 * 60_000;
const LIMIT = 20;
const CONCURRENCY = 8;

const FALLBACK_PATHS = [
  "tencent",
  "toutiao",
  "wangyi",
  "baidu",
  "baiduguoji",
  "faguang",
  "pengpaixinwen",
  "mbazhiku",
  "xinjingbao",
  "zaker",
  "xingdaohuanqiu",
  "xinhua",
  "ap",
  "reuters",
  "afp",
  "tass",
  "kyodo",
  "yonhap",
  "ansa",
  "bloomberg",
  "pti",
  "irna",
  "cnn",
  "niuyueshibao",
  "wapo",
  "wsj",
  "fox",
  "nbc",
  "npr",
  "bbc",
  "guardian",
  "ft",
  "times",
  "aljazeera",
  "yomiuri",
  "asahi",
  "abc-au",
  "un-news",
  "zhongguoxinwenwang",
  "global-times",
  "euronews",
  "le-monde",
  "le-figaro",
  "spiegel",
  "sz",
  "ard",
  "zdf",
  "el-pais",
  "svt",
  "dn",
  "nrk",
  "dr",
  "politiken",
  "srf",
  "orf",
  "rte",
  "publico",
  "kathimerini",
  "global-020",
  "global-027",
  "global-039",
  "global-072",
  "global-078",
  "global-085",
  "global-101",
  "global-152",
  "global-191",
  "global-223",
  "global-232",
  "global-338",
  "global-375",
  "global-378",
  "global-484",
  "beijixingdianlixinwenwang",
  "nengyuanjie/guonei",
  "nengyuanjie/guoji",
  "nengyuanjie/shate",
  "guojianengyuanwang",
  "chunengzhongguowang/hangye",
  "chunengzhongguowang/zhengce",
  "chunengzhongguowang/zhaobiao",
  "chunengzhongguowang/qiye",
  "suobiguangfu/yaowen",
  "suobiguangfu/qiye",
  "suobiguangfu/shichang",
  "suobiguangfu/caijing",
  "suobiguangfu/zhengce",
  "suobiguangfu/guoji",
  "suobiguangfu/hongguan",
  "suobiguangfu/zhaobiao",
  "suobiguangfu/xiangmu",
  "suobiguangfu/fangtan",
  "suobiguangfu/technology",
  "suobiguangfu/4549",
];

type RemoteItem = {
  titleOriginal?: string;
  titleZh?: string;
  url?: string;
  hotScore?: { raw?: string; status?: string };
};

type RemoteBoard = {
  platform?: { nameZh?: string };
  channel?: { nameZh?: string };
  items?: RemoteItem[];
};

const boardCache = new Map<string, { at: number; board: Board }>();
let catalogCache: { at: number; paths: string[] } | null = null;

function boardUrl(path: string) {
  return path.includes("/")
    ? `https://tgmeng.com/news-api/boards/${path}`
    : `https://tgmeng.com/news-api/boards/${path}/main`;
}

async function requestJson<T>(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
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

function readHot(hotScore: RemoteItem["hotScore"]) {
  const raw = Number(hotScore?.raw);
  return Number.isFinite(raw) && raw > 0 ? raw : undefined;
}

function homeOf(items: HotItem[], path: string) {
  const url = items.find((item) => item.url.startsWith("http"))?.url;
  if (!url) return `https://tgmeng.com/news/${path}`;
  try {
    return new URL(url).origin;
  } catch {
    return `https://tgmeng.com/news/${path}`;
  }
}

function displayName(data: RemoteBoard, path: string) {
  const platform = data.platform?.nameZh?.trim() || "";
  const channel = data.channel?.nameZh?.trim() || "";
  if (platform && channel && channel !== platform) return `${platform} · ${channel}`;
  return platform || channel || path;
}

type SnapshotItem = { title?: string; url?: string; hotScore?: string | number };
type SnapshotBoard = {
  platform?: { platform?: string };
  items?: SnapshotItem[];
};

function toItems(list: HotItem[]) {
  return list.filter((item) => item.title && item.url.startsWith("http")).slice(0, LIMIT);
}

async function loadFromSnapshot(path: string) {
  const data = await requestJson<{
    platform?: { platform?: string };
    platforms?: SnapshotBoard[];
  }>(`https://tgmeng.com/api/page-snapshot?path=${encodeURIComponent(`/news/${path}`)}`);
  const block = data.platforms?.[0];
  const name = block?.platform?.platform || data.platform?.platform || path;
  const list = toItems(
    (block?.items ?? []).map((item) => ({
      title: (item.title ?? "").trim(),
      url: item.url ?? "",
      hot: Number(item.hotScore) > 0 ? Number(item.hotScore) : undefined,
    })),
  );
  return { name, list };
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

export async function listNewsPaths() {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL) return catalogCache.paths;
  try {
    const data = await requestJson<{
      platforms?: { platform?: { path?: string } }[];
      remainingPlatformPaths?: string[];
    }>("https://tgmeng.com/api/page-snapshot?path=%2Fnews");
    const paths = [
      ...(data.platforms ?? []).map((item) => item.platform?.path ?? ""),
      ...(data.remainingPlatformPaths ?? []),
    ]
      .map((path) => path.replace(/^\/news\//, ""))
      .filter(Boolean);
    const unique = [...new Set(paths)];
    if (unique.length > 0) {
      catalogCache = { at: Date.now(), paths: unique };
      return unique;
    }
  } catch (error) {
    console.error("[hot] catalog", error instanceof Error ? error.message : error);
  }
  return FALLBACK_PATHS;
}

export async function getNewsBoard(path: string, force = false): Promise<Board> {
  const cached = boardCache.get(path);
  if (!force && cached && Date.now() - cached.at < BOARD_TTL) return cached.board;

  try {
    let name = path;
    let list: HotItem[] = [];
    try {
      const data = await requestJson<RemoteBoard>(boardUrl(path));
      name = displayName(data, path);
      list = toItems(
        (data.items ?? []).map((item) => ({
          title: (item.titleZh || item.titleOriginal || "").trim(),
          url: item.url ?? "",
          hot: readHot(item.hotScore),
        })),
      );
    } catch {
      list = [];
    }
    if (list.length === 0) {
      const snapshot = await loadFromSnapshot(path);
      name = snapshot.name;
      list = snapshot.list;
    }
    if (list.length === 0) throw new Error("暂时没有榜单数据");
    const board: Board = {
      id: path,
      name,
      category: "news",
      home: homeOf(list, path),
      color: colorFor(path),
      mark: markFor(name),
      updatedAt: Date.now(),
      items: list,
    };
    boardCache.set(path, { at: Date.now(), board });
    return board;
  } catch (error) {
    if (cached) return cached.board;
    const message = error instanceof Error && error.name === "AbortError" ? "源站超时" : "暂时拉取失败";
    console.error(`[hot] ${path}`, error instanceof Error ? error.message : error);
    return {
      id: path,
      name: path,
      category: "news",
      home: `https://tgmeng.com/news/${path}`,
      color: colorFor(path),
      mark: "榜",
      updatedAt: Date.now(),
      items: [],
      error: message,
    };
  }
}

export async function getAllNewsBoards(force = false) {
  const paths = await listNewsPaths();
  return mapPool(paths, CONCURRENCY, (path) => getNewsBoard(path, force));
}
