import { getClickStats, recordClick, todayKey } from "@/lib/clicks";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  const stats = await getClickStats();
  return json({ ...stats, today: todayKey() });
}

export async function POST(request: Request) {
  let category = "";
  try {
    const body = (await request.json()) as { category?: unknown };
    category = typeof body.category === "string" ? body.category : "";
  } catch {
    return json({ error: "请求无效" }, 400);
  }
  try {
    return json(await recordClick(category));
  } catch {
    return json({ error: "未知分类" }, 400);
  }
}
