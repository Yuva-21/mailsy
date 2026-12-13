import { cookies } from "next/headers";
import { DAILY_LIMIT } from "@/lib/pricing";
import type { QuotaState } from "@/lib/types";

const COOKIE_NAME = "mailsy_daily_quota";

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function resetsAt() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setUTCHours(24, 0, 0, 0);
  return midnight.toISOString();
}

function parseUsage(raw: string | undefined): { date: string; used: number } {
  const today = todayKey();
  if (!raw) return { date: today, used: 0 };

  try {
    const parsed = JSON.parse(raw) as { date?: string; used?: number };
    if (parsed.date !== today) return { date: today, used: 0 };
    return {
      date: today,
      used: Math.max(0, Math.min(DAILY_LIMIT, Number(parsed.used) || 0)),
    };
  } catch {
    return { date: today, used: 0 };
  }
}

export async function readQuota(): Promise<{
  used: number;
  state: QuotaState;
}> {
  const store = await cookies();
  const usage = parseUsage(store.get(COOKIE_NAME)?.value);
  return {
    used: usage.used,
    state: {
      limit: DAILY_LIMIT,
      used: usage.used,
      remaining: Math.max(0, DAILY_LIMIT - usage.used),
      date: usage.date,
      resetsAt: resetsAt(),
    },
  };
}

export async function writeQuota(used: number) {
  const store = await cookies();
  store.set(
    COOKIE_NAME,
    JSON.stringify({
      date: todayKey(),
      used: Math.max(0, Math.min(DAILY_LIMIT, used)),
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 48,
    },
  );
}
