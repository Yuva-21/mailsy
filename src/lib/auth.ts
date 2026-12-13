import { cookies, headers } from "next/headers";
import NextAuth, { type DefaultSession } from "next-auth";
import { getToken, type JWT } from "next-auth/jwt";
import Google from "next-auth/providers/google";
import {
  GOOGLE_ALL_SHEETS_SCOPES,
  GOOGLE_SHEETS_SCOPE,
} from "@/lib/auth-constants";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
    googleConnected?: boolean;
    googleSheetsScope?: boolean;
    tokenError?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    scope?: string;
    googleConnected?: boolean;
    tokenError?: string;
  }
}

const SESSION_MAX_AGE = 60 * 60 * 24 * 14;
const SESSION_UPDATE_AGE = 60 * 60 * 24;
const TOKEN_REFRESH_BUFFER_MS = 60_000;

export class GoogleTokenExpiredError extends Error {
  constructor() {
    super("Google access expired. Reconnect your Google account and try again.");
    this.name = "GoogleTokenExpiredError";
  }
}

function getAuthEnv() {
  return {
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    googleId: process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID,
    googleSecret:
      process.env.AUTH_GOOGLE_SECRET ?? process.env.GOOGLE_CLIENT_SECRET,
  };
}

export function isAuthConfigured() {
  const { secret, googleId, googleSecret } = getAuthEnv();
  return Boolean(secret && googleId && googleSecret);
}

function hasSheetsScope(scope: unknown): boolean {
  return (
    typeof scope === "string" &&
    scope.split(/\s+/).includes(GOOGLE_SHEETS_SCOPE)
  );
}

function isTokenFresh(token: JWT): boolean {
  if (!token.accessToken || typeof token.expiresAt !== "number") {
    return false;
  }
  return Date.now() < token.expiresAt * 1000 - TOKEN_REFRESH_BUFFER_MS;
}

async function refreshGoogleAccessToken(token: JWT): Promise<JWT> {
  const { googleId, googleSecret } = getAuthEnv();

  if (!token.refreshToken || !googleId || !googleSecret) {
    return { ...token, tokenError: "RefreshAccessTokenError" };
  }

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: googleId,
        client_secret: googleSecret,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const refreshed = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      scope?: string;
    };

    if (!response.ok || !refreshed.access_token) {
      return { ...token, tokenError: "RefreshAccessTokenError" };
    }

    return {
      ...token,
      accessToken: refreshed.access_token,
      expiresAt:
        Math.floor(Date.now() / 1000) + Number(refreshed.expires_in ?? 3600),
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      scope: refreshed.scope ?? token.scope,
      tokenError: undefined,
    };
  } catch {
    return { ...token, tokenError: "RefreshAccessTokenError" };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const { secret, googleId, googleSecret } = getAuthEnv();

  return {
    secret,
    trustHost: true,
    session: {
      strategy: "jwt",
      maxAge: SESSION_MAX_AGE,
      updateAge: SESSION_UPDATE_AGE,
    },
    pages: {
      signIn: "/login",
      error: "/login",
    },
    providers: [
      Google({
        clientId: googleId ?? "",
        clientSecret: googleSecret ?? "",
        authorization: {
          params: {
            // Google only returns a refresh token on the first consent unless we
            // ask for offline access and force the consent screen again.
            access_type: "offline",
            prompt: "select_account consent",
            scope: `openid email profile ${GOOGLE_ALL_SHEETS_SCOPES}`,
          },
        },
      }),
    ],
    callbacks: {
      async jwt({ token, account }) {
        if (account?.provider === "google") {
          const expiresIn =
            typeof account.expires_in === "number" ? account.expires_in : 3600;
          return {
            ...token,
            accessToken: account.access_token,
            refreshToken: account.refresh_token ?? token.refreshToken,
            expiresAt:
              account.expires_at ?? Math.floor(Date.now() / 1000) + expiresIn,
            scope: account.scope ?? token.scope,
            googleConnected: true,
            tokenError: undefined,
          };
        }

        if (!token.googleConnected || isTokenFresh(token)) {
          return token;
        }

        return refreshGoogleAccessToken(token);
      },
      session({ session, token }) {
        session.user = {
          ...session.user,
          id: token.sub ?? "",
        };
        session.googleConnected = Boolean(token.googleConnected);
        session.googleSheetsScope = hasSheetsScope(token.scope);
        session.tokenError = token.tokenError;
        return session;
      },
    },
  };
});

/**
 * Reads the signed-in user's Google OAuth access token from the encrypted
 * Auth.js JWT cookie on the server, refreshing it if expired.
 */
export async function getGoogleAccessToken(): Promise<string | null> {
  if (!isAuthConfigured()) return null;

  const { secret } = getAuthEnv();
  if (!secret) return null;

  const [cookieStore, requestHeaders] = await Promise.all([
    cookies(),
    headers(),
  ]);

  const secureCookie =
    cookieStore.has("__Secure-authjs.session-token") ||
    cookieStore.has("__Secure-authjs.session-token.0");

  const token = await getToken({
    req: { headers: requestHeaders },
    secret,
    secureCookie,
  });

  if (!token || !token.googleConnected) {
    return null;
  }

  if (isTokenFresh(token)) {
    return token.accessToken ?? null;
  }

  const refreshed = await refreshGoogleAccessToken(token);
  if (refreshed.tokenError || !refreshed.accessToken) {
    throw new GoogleTokenExpiredError();
  }

  return refreshed.accessToken;
}
