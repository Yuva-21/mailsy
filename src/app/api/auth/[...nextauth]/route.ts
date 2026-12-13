import type { NextRequest } from "next/server";
import { handlers, isAuthConfigured } from "@/lib/auth";

function unavailable() {
  return Response.json(
    {
      error:
        "Google sign-in is not configured on this deployment. Public sheet links and file uploads still work.",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export function GET(request: NextRequest) {
  if (!isAuthConfigured()) return unavailable();
  return handlers.GET(request);
}

export function POST(request: NextRequest) {
  if (!isAuthConfigured()) return unavailable();
  return handlers.POST(request);
}
