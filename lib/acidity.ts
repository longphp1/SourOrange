import type { Board, HotItem, TokenUsage } from "./types";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const TTL = 3 * 60_000;

type IndexSource = {
  id: string;
  name: string;
  mark: string;
  commentary: boolean;
};

const INDEXES: IndexSource[] = [
  { id: "allTalk", name: "酸橘热议", mark: "🗣️", commentary: true },
  { id: "dubang", name: "酸橘子 毒榜", mark: "😱", commentary: true },
  { id: "all", name: "酸橘子 综合", mark: "🐌", commentary: false },
  { id: "ai", name: "酸橘子 AI", mark: "🐌", commentary: false },
  { id: "sideline", name: "酸橘子 副业", mark: "🐌", commentary: false },
  { id: "technology", name: "酸橘子 科技", mark: "🐌", commentary: false },
  { id: "finance", name: "酸橘子 财经", mark: "🐌", commentary: false },
  { id: "education", name: "酸橘子 教育", mark: "🐌", commentary: false },
  { id: "entertainment", name: "酸橘子 娱乐", mark: "🐌", commentary: false },
  { id: "car", name: "酸橘子 汽车", mark: "🐌", commentary: false },
  { id: "sports", name: "酸橘子 体育", mark: "🐌", commentary: false },
  { id: "game", name: "酸橘子 游戏", mark: "🐌", commentary: false },
  { id: "livelihood", name: "酸橘子 民生", mark: "🐌", commentary: false },
];

type Remote = {
  data?: {
    dataUpdateTime?: string;
    aiPlatform?: string;
    aiModel?: string;
    aiFrom?: string;
    aiTotalTokens?: number;
    dataInfo?: { title?: string; desc?: string; hotScore?: number; sort?: number }[];
  };
};

const cache = new Map<string, { at: number; board: Board }>();
let tokenCache: { at: number; usage: TokenUsage } | null = null;

function brand(text: string) {
  return text.replaceAll("糖果梦", "酸橘子").replaceAll("糖果", "酸橘");
}

function readable(value?: string) {
  const text = value?.trim() ?? "";
  if (!text || text.includes("锟斤拷") || text.includes("\uFFFD")) return "";
  return text;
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

function emptyBoard(source: IndexSource, error?: string): Board {
  return {
    id: `index/${source.id}`,
    name: source.name,
    category: "acidity",
    home: "",
    color: "transparent",
    mark: source.mark,
    updatedAt: Date.now(),
    items: [],
    error,
  };
}

export async function getAcidityBoard(id: string, force = false): Promise<Board> {
  const source = INDEXES.find((item) => item.id === id) ?? {
    id,
    name: id,
    mark: "🐌",
    commentary: false,
  };
  const cacheKey = `index/${source.id}`;
  const cached = cache.get(cacheKey);
  if (!force && cached && Date.now() - cached.at < TTL) return cached.board;

  try {
    const payload = await requestJson<Remote>(`https://tgmeng.com/api/candy-index/${source.id}`);
    const data = payload.data;
    const items: HotItem[] = (data?.dataInfo ?? [])
      .map((item) => ({
        title: brand((item.title ?? "").trim()),
        url: "",
        hot: source.commentary ? undefined : item.hotScore,
        desc: item.desc ? brand(item.desc.trim()) : undefined,
      }))
      .filter((item) => item.title)
      .slice(0, source.commentary ? 10 : 30);
    if (items.length === 0) throw new Error("暂时没有榜单数据");
    const platform = readable(data?.aiPlatform);
    const model = readable(data?.aiModel);
    const provider = readable(data?.aiFrom);
    const board: Board = {
      ...emptyBoard(source),
      updatedAt: data?.dataUpdateTime ? Date.parse(data.dataUpdateTime) || Date.now() : Date.now(),
      items,
      meta: source.commentary
        ? {
            platform,
            model,
            provider,
            tokens: data?.aiTotalTokens && data.aiTotalTokens > 0 ? data.aiTotalTokens : undefined,
          }
        : undefined,
    };
    cache.set(cacheKey, { at: Date.now(), board });
    return board;
  } catch (error) {
    if (cached) return cached.board;
    console.error(`[hot] index/${source.id}`, error instanceof Error ? error.message : error);
    const message = error instanceof Error && error.name === "AbortError" ? "源站超时" : "暂时拉取失败";
    return emptyBoard(source, message);
  }
}

export async function getAllAcidityBoards(force = false) {
  const results = new Array<Board>(INDEXES.length);
  let cursor = 0;
  async function worker() {
    while (cursor < INDEXES.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await getAcidityBoard(INDEXES[index].id, force);
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, INDEXES.length) }, () => worker()));
  return results;
}

export async function getTokenUsage(force = false): Promise<TokenUsage | null> {
  if (!force && tokenCache && Date.now() - tokenCache.at < TTL) return tokenCache.usage;
  try {
    const data = await requestJson<{ todayTokens?: number; yesterdayTokens?: number }>("https://tgmeng.com/api/token-usage");
    const usage = { today: data.todayTokens ?? 0, yesterday: data.yesterdayTokens ?? 0 };
    tokenCache = { at: Date.now(), usage };
    return usage;
  } catch (error) {
    console.error("[hot] tokens", error instanceof Error ? error.message : error);
    return tokenCache?.usage ?? null;
  }
}
