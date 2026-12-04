import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "酸橘子 - 新闻热榜与酸度指数",
  description: "酸橘子聚合新闻热榜，并用酸度指数分析综合、AI、副业、科技、财经、教育、娱乐、汽车、体育、游戏、民生等全网热点。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="dark h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
