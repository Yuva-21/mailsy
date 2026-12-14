import { connection } from "next/server";
import { getServiceAccountEmail } from "@/lib/google-service-account";

export async function GET() {
  await connection();
  return Response.json(
    {
      webhookConfigured: Boolean(process.env.N8N_WEBHOOK_URL),
      demoMode: !process.env.N8N_WEBHOOK_URL,
      sheetServiceAccount: getServiceAccountEmail() || null,
      googleOAuthConfigured: Boolean(
        process.env.GOOGLE_CLIENT_ID &&
          process.env.GOOGLE_CLIENT_SECRET &&
          process.env.BETTER_AUTH_SECRET &&
          process.env.MONGODB_URI,
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
