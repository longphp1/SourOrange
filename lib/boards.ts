import { getAcidityBoard, getAllAcidityBoards } from "./acidity";
import { getAllNewsBoards, getNewsBoard } from "./tgmeng-news";
import { getTabBoard, getTabBoards, isTabCategory } from "./tgmeng-tabs";

export async function getBoard(id: string, force = false) {
  if (id.startsWith("index/")) return getAcidityBoard(id.slice("index/".length), force);
  const tab = await getTabBoard(id, force);
  if (tab) return tab;
  return getNewsBoard(id, force);
}

export async function getBoardsForCategory(category: string, force = false) {
  if (category === "acidity") return getAllAcidityBoards(force);
  if (category === "news") return getAllNewsBoards(force);
  if (isTabCategory(category)) return getTabBoards(category, force);
  return [];
}
