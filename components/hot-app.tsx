"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES, DEFAULT_CATEGORY } from "@/lib/categories";
import { formatAgo, formatClock, formatGrouped, formatHot } from "@/lib/format";
import type { Board, TokenUsage } from "@/lib/types";

const FAVORITES_KEY = "china-hot-news-favorites";

let landingStarted = false;

function postClick(category: string) {
  return fetch("/api/clicks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category }),
  });
}

function Logo({ board }: { board: Pick<Board, "color" | "mark" | "name"> }) {
  const emoji = board.color === "transparent";
  if (emoji) {
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center text-[22px] leading-none" aria-hidden>
        {board.mark}
      </span>
    );
  }
  return (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white"
      style={{ background: board.color }}
      aria-hidden
    >
      {board.mark}
    </span>
  );
}

function Rank({ index }: { index: number }) {
  const tone =
    index === 0 ? "bg-[#dc2626] text-white" : index === 1 ? "bg-[#f97316] text-white" : index === 2 ? "bg-[#a16207] text-white" : "bg-[#374151] text-[#d1d5db]";
  return (
    <span className={`mt-0.5 mr-3 inline-flex h-[1.25em] w-[1.25em] shrink-0 items-center justify-center rounded-md text-sm font-semibold leading-none ${tone}`}>
      {index + 1}
    </span>
  );
}

function HotCard({
  board,
  favorite,
  onToggleFavorite,
  onRefresh,
  refreshing,
}: {
  board: Board;
  favorite: boolean;
  onToggleFavorite: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <article className={`hot-card overflow-hidden rounded-xl bg-[#2e3641] ${expanded ? "" : ""}`}>
      <div className="bg-[#353c45] px-4 pt-4 pb-2">
        <div className="flex items-center">
          <Logo board={board} />
          <h2 className="ml-2 min-w-0 flex-1 truncate text-base font-semibold text-[#d1d7e0]">{board.name}</h2>
        </div>
      </div>
      <div className="flex items-center gap-3 bg-[#353c45] px-4 pb-2.5">
        <button
          type="button"
          className={`grid h-4 w-4 place-items-center ${favorite ? "text-[#bd9400]" : "text-[#8b95a3] hover:text-[#bd9400]"}`}
          aria-label={favorite ? `取消收藏${board.name}` : `收藏${board.name}`}
          aria-pressed={favorite}
          onClick={onToggleFavorite}
        >
          <Star filled={favorite} />
        </button>
        {board.home ? (
          <a
            href={board.home}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`打开${board.name}官网`}
            className="text-[#b7c1cf]/80 hover:text-white"
          >
            <ExternalIcon />
          </a>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[rgba(147,197,253,0.1)] px-1 py-0.5 text-sm text-[#d1d7e0]">
          <button
            type="button"
            className="grid h-4 w-4 place-items-center disabled:opacity-60"
            aria-label="刷新卡片数据"
            disabled={refreshing}
            onClick={onRefresh}
          >
            <RefreshIcon spinning={refreshing} />
          </button>
          {formatAgo(board.updatedAt, now)}
        </span>
      </div>
      <div className={`custom-scroll px-4 py-4 ${expanded ? "" : "max-h-80 overflow-y-auto"}`}>
        {board.error ? (
          <p className="py-8 text-center text-sm text-[#9aa6b5]">
            {board.error}
            <button type="button" className="mt-3 block w-full text-[#93c5fd]" onClick={onRefresh}>
              重试
            </button>
          </p>
        ) : (
          <ol className="grid list-none gap-3">
            {board.items.map((item, index) => {
              const hot = formatHot(item.hot);
              const titleClass = "min-w-0 flex-1 text-[15px] leading-6 text-[#d1d7e0]";
              return (
                <li key={`${item.title}-${index}`} className="flex items-start justify-between">
                  <Rank index={index} />
                  <div className={titleClass}>
                    {item.url ? (
                      <a href={item.url} target="_blank" rel="noreferrer noopener" title={item.title} className="hover:text-white">
                        {item.title}
                      </a>
                    ) : (
                      <span title={item.title}>{item.title}</span>
                    )}
                    {item.desc ? (
                      <p className="mt-0.5 text-[13px] leading-5 whitespace-pre-wrap text-[#9aa6b5]">
                        {item.desc.startsWith("【") ? item.desc : `· ${item.desc}`}
                      </p>
                    ) : null}
                  </div>
                  {item.label ? (
                    <span
                      className={`ml-1.5 shrink-0 text-right text-sm leading-6 ${/^\d{1,2}:\d{2}$/.test(item.label) ? "text-[#9aa6b5]" : "text-[#fca5a5]"}`}
                    >
                      {item.label}
                    </span>
                  ) : hot ? (
                    <span className="ml-1.5 min-w-[3.75rem] shrink-0 text-right text-sm leading-6 text-[#fca5a5]">🔥{hot}</span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {board.meta ? (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {board.meta.platform ? <MetaChip tone="blue">AI平台: {board.meta.platform}</MetaChip> : null}
          {board.meta.model ? <MetaChip tone="purple">模型: {board.meta.model}</MetaChip> : null}
          {board.meta.provider ? <MetaChip tone="green">提供人: {board.meta.provider}</MetaChip> : null}
          {board.meta.tokens ? <MetaChip tone="amber">Token: {formatGrouped(board.meta.tokens)}</MetaChip> : null}
        </div>
      ) : null}
      {!board.error && board.items.length > 6 ? (
        <button
          type="button"
          className="w-full border-t border-white/5 py-2 text-center text-xs text-[#9aa6b5] hover:text-white"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "收起" : `展开${board.name}热榜`}
        </button>
      ) : null}
    </article>
  );
}

function MetaChip({ tone, children }: { tone: "blue" | "purple" | "green" | "amber"; children: React.ReactNode }) {
  const colors = {
    blue: "bg-[#243044] text-[#93c5fd]",
    purple: "bg-[#2c2844] text-[#c4b5fd]",
    green: "bg-[#1e3330] text-[#6ee7b7]",
    amber: "bg-[#3a3424] text-[#fcd34d]",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs ${colors[tone]}`}>{children}</span>;
}

function SkeletonCard() {
  return (
    <div className="min-h-72 overflow-hidden rounded-xl bg-[#2e3641] p-4">
      <div className="mb-4 flex items-center gap-3">
        <span className="skeleton h-8 w-8 rounded-full" />
        <span className="skeleton h-4 w-24 rounded-full" />
      </div>
      <div className="grid gap-3">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className="skeleton h-3.5 rounded-full" style={{ width: `${92 - (index % 3) * 8}%` }} />
        ))}
      </div>
    </div>
  );
}

export function HotApp() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [tokens, setTokens] = useState<TokenUsage | null>(null);
  const [ready, setReady] = useState<Record<string, boolean>>({});
  const [loadError, setLoadError] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORY);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [menu, setMenu] = useState<"nav" | "user" | null>(null);
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const stored = window.localStorage.getItem(FAVORITES_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed)) setFavorites(parsed);
      } catch {
        setFavorites([]);
      }
    }
  }, []);

  useEffect(() => {
    if (landingStarted) return;
    landingStarted = true;
    void postClick(DEFAULT_CATEGORY).catch(() => undefined);
  }, []);

  useEffect(() => {
    const tick = () => setClock(formatClock());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (category === "saved") {
      setLoadError("");
      return;
    }
    if (ready[category]) return;
    const controller = new AbortController();
    async function load() {
      setLoadError("");
      try {
        const response = await fetch(`/api/boards?category=${category}`, { signal: controller.signal });
        if (!response.ok) throw new Error("加载失败");
        const data = (await response.json()) as { boards: Board[]; tokens?: TokenUsage | null };
        setBoards((current) => {
          const incoming = new Map(data.boards.map((board) => [board.id, board]));
          const kept = current.filter((board) => !incoming.has(board.id));
          return [...kept, ...data.boards];
        });
        if (data.tokens) setTokens(data.tokens);
        setReady((current) => ({ ...current, [category]: true }));
        setLoadError("");
      } catch (error) {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) return;
        setLoadError("热榜加载失败，请刷新页面");
      }
    }
    void load();
    return () => controller.abort();
  }, [category, ready]);

  function chooseCategory(id: string) {
    setCategory(id);
    setMenu(null);
    void postClick(id).catch(() => undefined);
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }

  async function refreshBoard(id: string) {
    setRefreshing(id);
    try {
      const response = await fetch(`/api/boards/${id}?refresh=1`);
      if (!response.ok) throw new Error("刷新失败");
      const data = (await response.json()) as { board: Board };
      setBoards((current) => current.map((board) => (board.id === id ? data.board : board)));
    } catch {
      setBoards((current) =>
        current.map((board) => (board.id === id ? { ...board, error: "刷新失败", items: board.items } : board)),
      );
    } finally {
      setRefreshing(null);
    }
  }

  async function share() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const visible = useMemo(() => {
    if (category === "saved") return boards.filter((board) => favorites.includes(board.id));
    return boards.filter((board) => board.category === category);
  }, [boards, category, favorites]);

  const activeLabel = CATEGORIES.find((item) => item.id === category)?.label ?? "新闻";
  const loading = category !== "saved" && !ready[category] && !loadError;

  return (
    <div className="min-h-screen bg-[#212830] text-[#d1d7e0]">
      <header className="fixed inset-x-0 top-0 z-30 h-16 border-b border-white/5 bg-[#212830]">
        <div className="mx-auto flex h-full max-w-[1400px] items-center gap-4 px-4 md:px-6">
          <a href="#news" className="flex shrink-0 items-center gap-2" aria-label="酸橘子首页" onClick={() => chooseCategory(DEFAULT_CATEGORY)}>
            <LogoMark />
            <span className="text-[22px] font-semibold tracking-wide text-white">酸</span>
            <span className="text-[22px] font-semibold tracking-wide text-[#fb923c]">橘子</span>
          </a>
          <nav className="hidden items-center gap-5 text-[15px] text-[#c5ced8] lg:flex" aria-label="站点">
            <span className="text-[#fb923c]">热榜</span>
            <span className="text-[#8b97a6]">AI模式</span>
            <span className="text-[#8b97a6]">自媒体</span>
            <span className="text-[#8b97a6]">专题</span>
            <span className="text-[#8b97a6]">日报</span>
            <span className="text-[#8b97a6]">招采</span>
            <span className="text-[#8b97a6]">状态</span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => void share()}
              className="rounded-full bg-[#5b4d86] px-3.5 py-1.5 text-sm text-white"
            >
              {copied ? "已复制" : "分享"}
            </button>
            <div className="relative">
              <button
                type="button"
                className="rounded-full bg-[#3d4c4a] px-3.5 py-1.5 text-sm text-white"
                aria-expanded={menu === "nav"}
                onClick={() => setMenu((current) => (current === "nav" ? null : "nav"))}
              >
                导航
              </button>
              {menu === "nav" ? (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/10 bg-[#2a3340] p-3 shadow-xl">
                  <div className="grid grid-cols-4 gap-1.5">
                    {CATEGORIES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`rounded-lg px-2 py-1.5 text-sm ${item.id === category ? "bg-[#3b82f6] text-white" : "text-[#d1d7e0] hover:bg-white/5"}`}
                        onClick={() => chooseCategory(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="relative">
              <button
                type="button"
                className="grid h-9 w-9 place-items-center rounded-full text-[#d1d7e0] hover:bg-white/5"
                aria-label="打开个人菜单"
                aria-expanded={menu === "user"}
                onClick={() => setMenu((current) => (current === "user" ? null : "user"))}
              >
                <UserIcon />
              </button>
              {menu === "user" ? (
                <div className="absolute right-0 mt-2 w-40 rounded-xl border border-white/10 bg-[#2a3340] p-1.5 shadow-xl">
                  <button
                    type="button"
                    className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5"
                    onClick={() => chooseCategory("saved")}
                  >
                    我的收藏
                  </button>
                  <Link
                    href="/analytics"
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5"
                    onClick={() => setMenu(null)}
                  >
                    数据分析
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pt-20 pb-16 md:px-6">
        <div className="flex gap-2.5 overflow-x-auto pb-1" aria-label="分类">
          {CATEGORIES.map((item) => {
            const active = item.id === category;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => chooseCategory(item.id)}
                className={`shrink-0 rounded-xl px-4 py-1.5 text-base ${active ? "bg-[#3b82f6] text-white" : "bg-[#374151] text-[#d1d7e0] hover:shadow-md"}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm text-[#9aa6b5]">
            {category === "acidity"
              ? "酸度指数使用大模型分析全网热点，聚合综合、AI、副业、科技、财经、教育、娱乐、汽车、体育、游戏、民生等实时趋势。"
              : loading
                ? "正在同步各平台热榜"
                : `${activeLabel}热榜 · ${visible.length} 个来源，点击标题打开原文。`}
          </p>
          {category === "acidity" && tokens ? (
            <>
              <span className="rounded-full bg-[#24352c] px-3 py-1 text-sm text-[#d1d7e0]">
                今日Token {formatGrouped(tokens.today)}
              </span>
              <span className="rounded-full bg-[#24352c] px-3 py-1 text-sm text-[#d1d7e0]">
                昨日Token {formatGrouped(tokens.yesterday)}
              </span>
            </>
          ) : null}
          {clock ? (
            <span className="rounded-full border border-white/10 px-3 py-1 text-sm text-[#d1d7e0]">{clock}</span>
          ) : null}
        </div>

        {loadError ? <p className="mt-8 text-center text-[#fca5a5]">{loadError}</p> : null}

        {loading ? (
          <div className="hot-grid mt-4">
            {Array.from({ length: 8 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : loadError && category !== "saved" && !ready[category] ? null : visible.length === 0 ? (
          <div className="mt-10 rounded-xl bg-[#2e3641] px-6 py-16 text-center">
            <p className="text-lg text-white">{category === "saved" ? "还没有收藏" : `${activeLabel}暂时没有榜单`}</p>
            <p className="mt-2 text-sm text-[#9aa6b5]">
              {category === "saved" ? "点卡片上的星标，榜单会留在这里。" : "这个分类的来源暂时没有拉到数据。"}
            </p>
          </div>
        ) : (
          <div className="hot-grid mt-4">
            {visible.map((board) => (
              <HotCard
                key={board.id}
                board={board}
                favorite={favorites.includes(board.id)}
                refreshing={refreshing === board.id}
                onToggleFavorite={() => toggleFavorite(board.id)}
                onRefresh={() => void refreshBoard(board.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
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

function Star({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 3.2 14.7 9l6.3.6-4.8 4.1 1.5 6.1L12 16.8 6.3 19.8 7.8 13.7 3 9.6 9.3 9 12 3.2Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
      <path d="M14 5h5v5M19 5l-9 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" className={spinning ? "animate-spin" : ""} aria-hidden>
      <path d="M20 12a8 8 0 1 1-2.2-5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 19.2c1.4-3 3.8-4.4 7-4.4s5.6 1.4 7 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
