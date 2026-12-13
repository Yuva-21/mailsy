import { connection } from "next/server";
import { readAuthStatus } from "@/lib/auth-status";

export async function GET() {
  // The status depends on the request's session cookie, so it must never be
  // prerendered at build time.
  await connection();
  const status = await readAuthStatus();
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
