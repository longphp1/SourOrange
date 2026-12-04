export type HotItem = {
  title: string;
  url: string;
  hot?: number;
  label?: string;
  desc?: string;
};

export type BoardMeta = {
  platform?: string;
  model?: string;
  provider?: string;
  tokens?: number;
};

export type Board = {
  id: string;
  name: string;
  category: string;
  home: string;
  color: string;
  mark: string;
  updatedAt: number;
  items: HotItem[];
  error?: string;
  meta?: BoardMeta;
};

export type TokenUsage = {
  today: number;
  yesterday: number;
};

export type Category = {
  id: string;
  label: string;
};
