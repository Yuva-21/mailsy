import { createSign } from "node:crypto";
import { GoogleSheetError } from "@/lib/google-sheet-error";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";

type CachedToken = {
  token: string;
  expiresAt: number;
};

let cachedToken: CachedToken | null = null;

export function getServiceAccountEmail() {
  return process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() ?? "";
}

function getServiceAccountKey() {
  const base64 = process.env.GOOGLE_PRIVATE_KEY_BASE64?.trim();
  if (base64) {
    return Buffer.from(base64, "base64").toString("utf8").trim();
  }

  const raw = process.env.GOOGLE_PRIVATE_KEY?.trim();
  if (!raw) return "";

  // Vercel and most dashboards store the PEM on one line with literal \n.
  return raw.replace(/\\n/g, "\n").trim();
}

export function isServiceAccountConfigured() {
  return Boolean(getServiceAccountEmail() && getServiceAccountKey());
}

function base64url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

async function requestServiceAccountToken() {
  const email = getServiceAccountEmail();
  const privateKey = getServiceAccountKey();

  if (!email || !privateKey) {
    throw new GoogleSheetError(
      "Google service account access is not configured.",
      503,
    );
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: email,
      scope: SHEETS_SCOPE,
      aud: TOKEN_URL,
      iat: issuedAt,
      exp: issuedAt + 3600,
    }),
  );
  const signingInput = `${header}.${payload}`;

  let signature: string;
  try {
    const signer = createSign("RSA-SHA256");
    signer.update(signingInput);
    signer.end();
    signature = signer.sign(privateKey).toString("base64url");
  } catch {
    throw new GoogleSheetError(
      "The Google service account key is invalid. Check GOOGLE_PRIVATE_KEY or GOOGLE_PRIVATE_KEY_BASE64.",
      500,
    );
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signingInput}.${signature}`,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new GoogleSheetError(
      "Google rejected the service account credentials. Check the key, the service account email, and that the Google Sheets API is enabled.",
      502,
    );
  }

  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new GoogleSheetError(
      "Google did not return a service account access token.",
      502,
    );
  }

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(300, data.expires_in ?? 3600) * 1000,
  };

  return cachedToken.token;
}

export async function getServiceAccountToken() {
  if (cachedToken && cachedToken.expiresAt - Date.now() > 60_000) {
    return cachedToken.token;
  }

  return requestServiceAccountToken();
}
