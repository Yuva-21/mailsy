import { auth, isAuthConfigured } from "@/lib/auth";
import type { AuthStatus } from "@/lib/auth-types";

/**
 * Resolves the current session without making authentication a hard
 * requirement for the rest of the app. Any provider or token hiccup is
 * reported as `error` instead of taking the page down.
 */
export async function readAuthStatus(): Promise<AuthStatus> {
  if (!isAuthConfigured()) {
    return {
      configured: false,
      authenticated: false,
      user: null,
      googleConnected: false,
      googleSheetsScope: false,
      error: false,
    };
  }

  try {
    const session = await auth();

    if (!session?.user) {
      return {
        configured: true,
        authenticated: false,
        user: null,
        googleConnected: false,
        googleSheetsScope: false,
        error: false,
      };
    }

    return {
      configured: true,
      authenticated: true,
      user: {
        id: session.user.id ?? "",
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        image: session.user.image,
      },
      googleConnected: Boolean(session.googleConnected),
      googleSheetsScope: Boolean(session.googleSheetsScope),
      error: false,
    };
  } catch (error) {
    console.error("[mailsy] Could not read the auth session", error);
    return {
      configured: true,
      authenticated: false,
      user: null,
      googleConnected: false,
      googleSheetsScope: false,
      error: true,
    };
  }
}
