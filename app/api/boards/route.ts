import { getTokenUsage } from "@/lib/acidity";
import { getBoardsForCategory } from "@/lib/boards";
import { CATEGORIES } from "@/lib/categories";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const refresh = url.searchParams.get("refresh") === "1";
  const category = url.searchParams.get("category") || "news";
  if (!CATEGORIES.some((item) => item.id === category) || category === "saved") {
    return Response.json({ error: "未知分类" }, { status: 400 });
  }
  const [boards, tokens] = await Promise.all([
    getBoardsForCategory(category, refresh),
    category === "acidity" || category === "news" ? getTokenUsage(refresh) : Promise.resolve(null),
  ]);
  return Response.json({ boards, tokens, fetchedAt: Date.now() });
}
