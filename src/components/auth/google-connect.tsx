"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CircleAlert,
  Loader2,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { useAuthStatus } from "@/components/auth/auth-provider";
import { signInWithGoogle, signOutUser } from "@/lib/auth-client";
import { GOOGLE_ALL_SHEETS_SCOPES } from "@/lib/auth-constants";

export function GoogleConnect() {
  const { status, loading, refresh } = useAuthStatus();
  const [pending, setPending] = useState(false);

  const connectSheets = async () => {
    setPending(true);
    try {
      await signInWithGoogle("/compose", {
        access_type: "offline",
        prompt: "consent",
        scope: `openid email profile ${GOOGLE_ALL_SHEETS_SCOPES}`,
      });
    } catch {
      toast.error("Could not connect Google Sheets. Try again.");
      setPending(false);
    }
  };

  const signOut = async () => {
    setPending(true);
    try {
      await signOutUser();
      await refresh();
      toast.success("Signed out. Public sheet links still work.");
    } catch {
      toast.error("Could not sign out.");
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#e8e0d1] bg-[#faf6ed] px-3 py-2.5 text-[0.66rem] text-[#81796b]">
        <Loader2 className="size-3.5 animate-spin" />
        Checking Google connection…
      </div>
    );
  }

  if (!status.configured) {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#e8e0d1] bg-[#faf6ed] px-3 py-2.5">
        <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-[#8b8375]" />
        <p className="text-[0.66rem] leading-relaxed text-[#81796b]">
          Google sign-in is not configured on this deployment yet.{" "}
          <Link
            href="/login"
            className="font-bold text-[#1d1b16] underline decoration-[#ff5c35] underline-offset-2"
          >
            See the setup steps
          </Link>
          .
        </p>
      </div>
    );
  }

  if (status.error) {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#f0d5c9] bg-[#fff4ee] px-3 py-2.5">
        <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-[#b8401f]" />
        <p className="text-[0.66rem] leading-relaxed text-[#8d4a35]">
          The account service is unavailable right now. Public links and file
          uploads still work.
        </p>
      </div>
    );
  }

  if (!status.authenticated) {
    return (
      <div className="mt-3 rounded-xl border border-[#e8e0d1] bg-[#faf6ed] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[0.7rem] font-extrabold text-[#2e2b24]">
              Private Google Sheets
            </p>
            <p className="mt-0.5 text-[0.64rem] leading-relaxed text-[#81796b]">
              Sign in so Mailsy can read sheets you already have access to.
            </p>
          </div>
          <GoogleSignInButton
            label="Sign in with Google"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1d1b16] bg-[#1d1b16] px-3.5 text-[0.7rem] font-bold text-[#fffdf8] disabled:opacity-60"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-[#dfe6c8] bg-[#f6f9e9] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[0.7rem] font-extrabold text-[#3f4a17]">
            {status.googleConnected ? (
              <BadgeCheck className="size-3.5" />
            ) : (
              <ShieldCheck className="size-3.5" />
            )}
            {status.googleConnected
              ? "Google account connected"
              : "Signed in, Sheets not linked"}
          </p>
          <p className="mt-0.5 truncate text-[0.64rem] text-[#66703c]">
            {status.user?.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {status.googleConnected && status.googleSheetsScope ? (
            <span className="rounded-full bg-[#e3edc8] px-2.5 py-1 text-[0.6rem] font-bold text-[#46531a]">
              Sheets access ready
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void connectSheets()}
              disabled={pending}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1d1b16] bg-[#1d1b16] px-3 text-[0.66rem] font-bold text-[#fffdf8] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="size-3.5" />
              )}
              Grant Sheets access
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={pending}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-[#d5dcbd] text-[#66703c] hover:bg-[#edf2d8] disabled:opacity-60"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
