import type { Category } from "./types";

export const CATEGORIES: Category[] = [
  { id: "acidity", label: "酸度指数" },
  { id: "news", label: "新闻" },
  { id: "ai", label: "AI" },
  { id: "side", label: "副业" },
  { id: "deals", label: "羊毛" },
  { id: "media", label: "媒体" },
  { id: "life", label: "生活" },
  { id: "community", label: "社区" },
  { id: "finance", label: "财经" },
  { id: "stock", label: "股讯" },
  { id: "futures", label: "期货" },
  { id: "sports", label: "体育" },
  { id: "auto", label: "汽车" },
  { id: "tech", label: "科技" },
  { id: "edu", label: "教育" },
  { id: "design", label: "设计" },
  { id: "video", label: "影音" },
  { id: "game", label: "游戏" },
  { id: "health", label: "健康" },
  { id: "tv", label: "电视" },
  { id: "saved", label: "收藏" },
];

export const DEFAULT_CATEGORY = "news";
