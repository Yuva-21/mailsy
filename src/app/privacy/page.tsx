import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Mailsy handles your Google account, Google Sheets data, sender profile, and campaign delivery.",
};

const sections = [
  {
    title: "1. Information we collect",
    body: [
      "When you sign in with Google, Mailsy receives your basic Google profile information (name, email address, and profile picture) via Auth.js (OAuth 2.0).",
      "If you complete the optional account profile form on /login, we store your name, sender/reply-to email, company, role, primary use case, and preferred AI language in our MongoDB database so your composer can pre-fill your sender details.",
      "If you use Mailsy without signing in, no account record is created. Browser-only quota tracking uses an HTTP-only cookie.",
    ],
  },
  {
    title: "2. Google Sheets & Google Drive access",
    body: [
      "When you connect Google Sheets, Mailsy requests read-only access (spreadsheets.readonly and drive.metadata.readonly). Mailsy uses these permissions solely to list your Google Spreadsheets and read the spreadsheet tab you explicitly select to import recipients.",
      "Mailsy never modifies, deletes, or shares your Google Sheets or Google Drive files, and never stores your spreadsheet contents permanently on our servers.",
    ],
  },
  {
    title: "3. Google API Services User Data Policy",
    body: [
      "Mailsy's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.",
      "We do not sell your Google user data, use it for advertising, or transfer it to third parties except as necessary to provide the core email-campaign functionality you initiate.",
    ],
  },
  {
    title: "4. Campaign delivery & AI drafting",
    body: [
      "When you click Send, Mailsy forwards the sender details, email subject/body, and recipient list you configured to the n8n webhook URL configured for your deployment.",
      "When you use the optional AI Writer, your prompt and optional current draft are sent to the Google Gemini API solely to generate email copy for you.",
    ],
  },
  {
    title: "5. Data retention & revocation",
    body: [
      "You can sign out at any time from /login or the composer, and you can revoke Mailsy's access to your Google account at any time via your Google Account Permissions page (myaccount.google.com/permissions).",
      "To request deletion of your saved profile data, contact the site administrator via mailsy.vercel.app.",
    ],
  },
];

export default function PrivacyPolicyPage() {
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6d5] px-3 py-1 text-[0.66rem] font-bold text-[#4c5b10]">
              <ShieldCheck className="size-3.5" /> Legal
            </span>
            <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1d1b16] sm:text-[2.4rem]">
              Privacy Policy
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
              <span>Questions? Visit our Terms of Service.</span>
              <Link
                href="/terms"
                className="font-bold text-[#1d1b16] underline decoration-[#ff5c35] underline-offset-4"
              >
                Read Terms of Service →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
