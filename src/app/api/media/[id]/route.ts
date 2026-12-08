import { one } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await one<{ data: Uint8Array | null; mime_type: string }>("SELECT data, mime_type FROM media WHERE id = ?", [id]);
  if (!row || !row.data) return new Response("Not found", { status: 404 });
  const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data as unknown as ArrayBuffer);
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": row.mime_type,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
