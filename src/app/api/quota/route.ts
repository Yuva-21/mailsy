import { readQuota } from "@/lib/quota";

export async function GET() {
  const { state } = await readQuota();
  return Response.json(state, {
    headers: { "Cache-Control": "no-store" },
  });
}
