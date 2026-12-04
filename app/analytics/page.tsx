import type { Metadata } from "next";
import { AnalyticsPage } from "@/components/analytics-page";

export const metadata: Metadata = {
  title: "数据分析 - 酸橘子",
  description: "酸橘子分类点击统计，包含总点击、每日点击和各分类点击。",
};

export default function Analytics() {
  return <AnalyticsPage />;
}
