import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service and Terms & Conditions for using Mailsy.",
};

const sections = [
  {
    title: "1. Acceptance of terms",
    body: [
      "By accessing or using Mailsy (mailsy.vercel.app), you agree to be bound by these Terms of Service and Terms & Conditions. If you do not agree, do not use the service.",
    ],
  },
  {
    title: "2. Acceptable use & anti-spam policy",
    body: [
      "Mailsy is designed for permission-based, one-to-one outreach and legitimate communications. You agree not to use Mailsy to send unsolicited bulk spam, phishing messages, malware, or unlawful content.",
      "You are solely responsible for ensuring you have a lawful basis and appropriate consent to contact every recipient in your campaign.",
    ],
  },
  {
    title: "3. Google account & third-party services",
    body: [
      "Optional Google OAuth sign-in grants Mailsy read-only access to list and import your Google Sheets. You may revoke access at any time from your Google Account settings.",
      "Actual email delivery is handled by your configured n8n workflow, and optional AI drafting is powered by Google Gemini. Your use of those third-party services is subject to their respective terms.",
    ],
  },
  {
    title: "4. Quotas & availability",
    body: [
      "Free usage is subject to a daily sending quota (100 recipients per day unless otherwise configured). We may modify, suspend, or discontinue features at any time without prior notice.",
    ],
  },
  {
    title: "5. Disclaimer & limitation of liability",
    body: [
      "Mailsy is provided on an “as is” and “as available” basis without warranties of any kind. To the maximum extent permitted by law, Mailsy and its contributors shall not be liable for any indirect, incidental, or consequential damages arising from your use of the service.",
    ],
  },
];

export default function TermsPage() {
  return (
    <section className="shell py-10 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[0.76rem] font-bold text-[#6f685b] transition-colors hover:text-[#1d1b16]"
        >
          <ArrowLeft className="size-3.5" />
          Back to home
        </Link>

        <div className="mt-5 overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] shadow-[0_24px_70px_rgba(54,45,29,0.08)]">
          <header className="border-b border-[#ece4d5] bg-[#faf6ed] px-6 py-6 sm:px-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0ea] px-3 py-1 text-[0.66rem] font-bold text-[#a64025]">
              <FileText className="size-3.5" /> Legal
            </span>
            <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1d1b16] sm:text-[2.4rem]">
              Terms of Service &amp; Conditions
            </h1>
            <p className="mt-2 text-[0.8rem] text-[#6f685b]">
              Effective date: December 13, 2026 · Applies to Mailsy (
              <span className="font-semibold text-[#3f3a30]">
                mailsy.vercel.app
              </span>
              )
            </p>
          </header>

          <div className="space-y-6 p-6 sm:p-8">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-[1.05rem] font-extrabold tracking-[-0.02em] text-[#1d1b16]">
                  {section.title}
                </h2>
                <div className="mt-2 space-y-2.5 text-[0.86rem] leading-relaxed text-[#5c564a]">
                  {section.body.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efe8da] pt-5 text-[0.76rem] text-[#81796b]">
              <span>Also review how we handle your data.</span>
              <Link
                href="/privacy"
                className="font-bold text-[#1d1b16] underline decoration-[#ff5c35] underline-offset-4"
              >
                Read Privacy Policy →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
