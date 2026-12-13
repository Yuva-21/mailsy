"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { useAuthStatus } from "@/components/auth/auth-provider";
import { signInWithGoogle, signOutUser } from "@/lib/auth-client";
import { GOOGLE_ALL_SHEETS_SCOPES } from "@/lib/auth-constants";
import { Label } from "@/components/ui/label";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const setupLinks = [
  {
    label: "Create Google OAuth credentials",
    href: "https://console.cloud.google.com/apis/credentials",
  },
  {
    label: "Enable the Google Sheets API",
    href: "https://console.cloud.google.com/apis/library/sheets.googleapis.com",
  },
  {
    label: "Enable the Google Drive API",
    href: "https://console.cloud.google.com/apis/library/drive.googleapis.com",
  },
  {
    label: "Configure the OAuth consent screen",
    href: "https://console.cloud.google.com/apis/credentials/consent",
  },
];

type ProfileFormState = {
  name: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  preferredLanguage: "english" | "hindi";
  onboardingCompleted: boolean;
};

export function LoginPanel() {
  const { status, loading, refresh } = useAuthStatus();
  const [pending, setPending] = useState(false);

  const [profileLoading, setProfileLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profile, setProfile] = useState<ProfileFormState>({
    name: "",
    email: "",
    company: "",
    role: "",
    useCase: "Cold outreach",
    preferredLanguage: "english",
    onboardingCompleted: false,
  });

  useEffect(() => {
    if (!status.authenticated) return;

    let cancelled = false;
    fetch("/api/user/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            profile?: Partial<ProfileFormState> | null;
          } | null,
        ) => {
          if (cancelled || !data?.profile) return;
          setProfile({
            name: data.profile.name ?? status.user?.name ?? "",
            email: data.profile.email ?? status.user?.email ?? "",
            company: data.profile.company ?? "",
            role: data.profile.role ?? "",
            useCase: data.profile.useCase || "Cold outreach",
            preferredLanguage:
              data.profile.preferredLanguage === "hindi" ? "hindi" : "english",
            onboardingCompleted: Boolean(data.profile.onboardingCompleted),
          });
        },
      )
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status.authenticated, status.user?.email, status.user?.name]);

  const grantSheets = async () => {
    setPending(true);
    try {
      await signInWithGoogle("/login", {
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
      toast.success("Signed out.");
    } catch {
      toast.error("Could not sign out.");
    } finally {
      setPending(false);
    }
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile.name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    if (!profile.email.trim() || !profile.email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setSavingProfile(true);
    try {
      const response = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        profile?: ProfileFormState;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Could not save your profile.");
      }
      if (data.profile) {
        setProfile(data.profile);
      }
      toast.success("Profile saved to your account.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save your profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#ddd5c6] bg-[#fffdf8] px-4 py-2 text-[0.78rem] font-semibold text-[#81796b]">
          <Loader2 className="size-4 animate-spin" />
          Checking your session…
        </span>
      </div>
    );
  }

  if (!status.configured) {
    return (
      <div className="rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] p-6 shadow-[0_24px_70px_rgba(54,45,29,0.08)] sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0ea] px-3 py-1 text-[0.66rem] font-bold text-[#a64025]">
          <CircleAlert className="size-3.5" /> Not configured yet
        </span>
        <h1 className="mt-4 text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#1d1b16]">
          Add accounts when you are ready.
        </h1>
        <p className="mt-3 max-w-xl text-[0.86rem] leading-relaxed text-[#6f685b]">
          Mailsy uses <span className="font-bold text-[#3f3a30]">Auth.js</span>{" "}
          with Google OAuth to sign you in and fetch your private Google Sheets.
          Public links, CSV, and Excel imports still work without an account.
        </p>

        <div className="mt-6 rounded-2xl border border-[#e8e0d1] bg-[#faf6ed] p-4">
          <p className="text-[0.7rem] font-extrabold uppercase tracking-[0.12em] text-[#8b8375]">
            Required environment variables (.env.local)
          </p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-[#1d1b16] p-3 text-[0.7rem] leading-relaxed text-[#f4efe3]">
{`AUTH_SECRET=
AUTH_URL=http://localhost:3000
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=`}
          </pre>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-[#81796b]">
            Add{" "}
            <code className="rounded bg-[#efe8d9] px-1 py-0.5 font-semibold text-[#4f4a40]">
              http://localhost:3000/api/auth/callback/google
            </code>{" "}
            as an authorised redirect URI in Google Cloud Console, and enable
            both the Google Sheets API and Google Drive API.
          </p>
        </div>

        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {setupLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-[#e4dccd] bg-[#fffdf8] px-3 py-2.5 text-[0.72rem] font-bold text-[#3f3a30] transition-colors hover:border-[#1d1b16]"
              >
                {link.label}
                <ArrowRight className="size-3.5 shrink-0 text-[#8b8375]" />
              </a>
            </li>
          ))}
        </ul>

        <Link
          href="/compose"
          className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-4 text-[0.8rem] font-bold text-[#fffdf8]"
        >
          Continue without an account
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    );
  }

  if (!status.authenticated) {
    return (
      <div className="overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] shadow-[0_24px_70px_rgba(54,45,29,0.08)]">
        <div className="border-b border-[#ece4d5] bg-[#faf6ed] px-6 py-5 sm:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6d5] px-3 py-1 text-[0.66rem] font-bold text-[#4c5b10]">
            <ShieldCheck className="size-3.5" /> Google OAuth
          </span>
          <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#1d1b16]">
            Sign in with Google.
          </h1>
          <p className="mt-2 max-w-xl text-[0.84rem] leading-relaxed text-[#6f685b]">
            Connect your Google account to save your sender profile, pick your
            private Google Sheets directly, and pre-fill campaigns.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <GoogleSignInButton callbackURL="/login" />
            <Link
              href="/compose"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#d9d0bf] bg-[#fffdf8] px-5 text-[0.8rem] font-bold text-[#3f3a30] transition-colors hover:border-[#1d1b16]"
            >
              Continue without an account
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-6 rounded-2xl border border-[#e8e0d1] bg-[#faf6ed] p-4">
            <p className="text-[0.7rem] font-extrabold text-[#3f3a30]">
              Seeing &ldquo;Access blocked: Mailsy has not completed Google verification&rdquo;?
            </p>
            <p className="mt-1 text-[0.68rem] leading-relaxed text-[#81796b]">
              In Google Cloud Console → <span className="font-semibold text-[#4f4a40]">OAuth consent screen → Audience</span>,
              add your Gmail under <span className="font-semibold text-[#4f4a40]">Test users</span> while the app is in Testing mode.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] shadow-[0_24px_70px_rgba(54,45,29,0.08)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ece4d5] bg-[#faf6ed] px-6 py-5 sm:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6d5] px-3 py-1 text-[0.66rem] font-bold text-[#4c5b10]">
            <BadgeCheck className="size-3.5" /> Signed in
          </span>
          <h1 className="mt-2.5 text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#1d1b16]">
            {profile.name || status.user?.name || "Your Google account"}
          </h1>
          <p className="mt-0.5 text-[0.82rem] text-[#6f685b]">
            {status.user?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          disabled={pending}
          className="inline-flex h-9 items-center rounded-full border border-[#d9d0bf] bg-[#fffdf8] px-3.5 text-[0.72rem] font-bold text-[#6f685b] transition-colors hover:border-[#b8401f] hover:text-[#b8401f] disabled:opacity-60"
        >
          Sign out
        </button>
      </div>

      <div className="p-6 sm:p-8">

      <div className="rounded-2xl border border-[#e8e0d1] bg-[#faf6ed] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-[0.72rem] font-extrabold text-[#3f3a30]">
              {status.googleConnected && status.googleSheetsScope ? (
                <BadgeCheck className="size-4 text-[#4c5b10]" />
              ) : (
                <ShieldCheck className="size-4 text-[#8b8375]" />
              )}
              {status.googleConnected && status.googleSheetsScope
                ? "Google Sheets access connected"
                : "Google Sheets access not granted yet"}
            </p>
            <p className="mt-0.5 text-[0.68rem] text-[#81796b]">
              {status.googleConnected && status.googleSheetsScope
                ? "Your spreadsheets can be selected directly inside the composer."
                : "Grant read-only Sheets & Drive metadata access to pick your sheets."}
            </p>
          </div>
          {!(status.googleConnected && status.googleSheetsScope) ? (
            <button
              type="button"
              onClick={() => void grantSheets()}
              disabled={pending}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1d1b16] px-3.5 text-[0.72rem] font-bold text-[#fffdf8] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="size-3.5" />
              )}
              Grant Sheets access
            </button>
          ) : null}
        </div>
      </div>

      <form onSubmit={(e) => void saveProfile(e)} className="mt-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[0.78rem] font-extrabold text-[#1d1b16]">
            Tell us about yourself
          </p>
          {profile.onboardingCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6d5] px-2.5 py-0.5 text-[0.62rem] font-bold text-[#4c5b10]">
              <Check className="size-3" strokeWidth={3} /> Saved
            </span>
          ) : null}
        </div>

        {profileLoading ? (
          <div className="flex items-center gap-2 py-4 text-[0.74rem] text-[#81796b]">
            <Loader2 className="size-4 animate-spin" /> Loading your details…
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label
                  htmlFor="profile-name"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  Full name
                </Label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  className="field mt-1 h-10 text-[0.84rem]"
                  placeholder="Ada Lovelace"
                  value={profile.name}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label
                  htmlFor="profile-email"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  Sender / reply-to email
                </Label>
                <input
                  id="profile-email"
                  type="email"
                  required
                  className="field mt-1 h-10 text-[0.84rem]"
                  placeholder="you@company.com"
                  value={profile.email}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label
                  htmlFor="profile-company"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  Company / Organization
                </Label>
                <input
                  id="profile-company"
                  type="text"
                  className="field mt-1 h-10 text-[0.84rem]"
                  placeholder="Acme Inc."
                  value={profile.company}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, company: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label
                  htmlFor="profile-role"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  Your role
                </Label>
                <input
                  id="profile-role"
                  type="text"
                  className="field mt-1 h-10 text-[0.84rem]"
                  placeholder="Founder, Growth, Recruiter…"
                  value={profile.role}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, role: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label
                  htmlFor="profile-usecase"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  What will you use Mailsy for?
                </Label>
                <select
                  id="profile-usecase"
                  className="field mt-1 h-10 py-1.5 text-[0.84rem]"
                  value={profile.useCase}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, useCase: e.target.value }))
                  }
                >
                  <option value="Cold outreach">Cold outreach</option>
                  <option value="Event invites">Event invites</option>
                  <option value="Recruiting">Recruiting</option>
                  <option value="Customer updates">Customer updates</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <Label
                  htmlFor="profile-language"
                  className="text-[0.7rem] font-bold text-[#4f4a40]"
                >
                  Preferred AI email language
                </Label>
                <select
                  id="profile-language"
                  className="field mt-1 h-10 py-1.5 text-[0.84rem]"
                  value={profile.preferredLanguage}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      preferredLanguage:
                        e.target.value === "hindi" ? "hindi" : "english",
                    }))
                  }
                >
                  <option value="english">English</option>
                  <option value="hindi">Hindi (हिंदी)</option>
                </select>
              </div>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="submit"
            disabled={savingProfile || profileLoading}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-5 text-[0.8rem] font-bold text-[#fffdf8] transition-colors hover:bg-[#312d25] disabled:opacity-60"
          >
            {savingProfile ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save details
          </button>
          <Link
            href="/compose"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#d9d0bf] bg-[#fffdf8] px-4 text-[0.8rem] font-bold text-[#3f3a30] hover:border-[#1d1b16]"
          >
            Open the composer
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </form>
      </div>
    </div>
  );
}
