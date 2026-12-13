import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json(
    {
      webhookConfigured: Boolean(process.env.N8N_WEBHOOK_URL),
      demoMode: !process.env.N8N_WEBHOOK_URL,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
