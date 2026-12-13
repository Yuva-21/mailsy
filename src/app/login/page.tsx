import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LockKeyhole, Sheet, Sparkles } from "lucide-react";
import { LoginPanel } from "@/components/auth/login-panel";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Connect your Google account so Mailsy can import private Google Sheets. Public links and file uploads work without an account.",
};

const points = [
  {
    icon: Sheet,
    title: "Read-only Sheets access",
    body: "Mailsy asks for the spreadsheets.readonly scope. It can read the sheets you choose, not edit them.",
  },
  {
    icon: LockKeyhole,
    title: "No public sharing needed",
    body: "Keep the sheet private. Your own Google permissions decide which files Mailsy can open.",
  },
  {
    icon: Sparkles,
    title: "Optional by design",
    body: "Composing, CSV uploads, and public sheet links work without signing in.",
  },
];

export default function LoginPage() {
  return (
    <section className="shell grid gap-8 py-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:py-16">
      <div data-reveal className="min-w-0">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9d0bf] bg-[#fffdf8]/70 px-3 py-1.5 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#5c564a]">
          <span className="size-1.5 rounded-full bg-[#ff5c35]" />
          Accounts
        </span>
        <h1 className="mt-4 max-w-xl text-[2.4rem] font-extrabold leading-[0.98] tracking-[-0.03em] text-[#1d1b16] sm:text-[3rem]">
          Private sheets,
          <br />
          without the busywork.
        </h1>
        <p className="mt-4 max-w-lg text-[0.9rem] leading-relaxed text-[#6f685b]">
          Connect Google once and import the spreadsheets you already use. No
          “anyone with the link” setting, no re-uploading the same list.
        </p>

        <ul className="mt-7 grid gap-3">
          {points.map((point) => (
            <li
              key={point.title}
              className="flex gap-3 rounded-2xl border border-[#e4dccd] bg-[#fffdf8]/70 p-3.5"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border border-[#ddd5c6] bg-[#faf6ed] text-[#3f3a30]">
                <point.icon className="size-4" />
              </span>
              <div>
                <p className="text-[0.78rem] font-extrabold text-[#2e2b24]">
                  {point.title}
                </p>
                <p className="mt-0.5 text-[0.7rem] leading-relaxed text-[#81796b]">
                  {point.body}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <Link
          href="/compose"
          className="mt-6 inline-flex items-center gap-1.5 text-[0.76rem] font-bold text-[#1d1b16] underline decoration-[#ff5c35] underline-offset-4"
        >
          Skip for now — open the composer
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      <div data-reveal className="min-w-0">
        <LoginPanel />
      </div>
    </section>
  );
}
