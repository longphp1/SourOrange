import { getBoard } from "@/lib/boards";

export async function GET(request: Request, context: { params: Promise<{ id: string[] }> }) {
  const { id } = await context.params;
  const refresh = new URL(request.url).searchParams.get("refresh") === "1";
  const board = await getBoard(id.join("/"), refresh);
  if (!board) return Response.json({ error: "未找到榜单" }, { status: 404 });
  return Response.json({ board });
}
