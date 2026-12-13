import {
  ArrowUpRight,
  Check,
  Code2,
  KeyRound,
  ServerCog,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { SplitHoverLabel } from "@/components/site/split-link";
import Link from "next/link";

const checks = [
  "One signed POST from Mailsy to your webhook",
  "Recipient-level payload for your own Gmail node",
  "Daily cap enforced before the request leaves the app",
  "No Gmail password, no inbox access, no vendor lock-in",
];

export function IntegrationSection() {
  return (
    <section id="integrations" className="section-pad relative">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14">
          <div className="min-w-0">
            <SectionHeading
              eyebrow="API-native by design"
              title={
                <>
                  A tiny bridge between your form and your{" "}
                  <span className="relative inline-block">
                    <span className="absolute inset-x-0 bottom-1 h-3 -rotate-1 rounded-full bg-[#b9e8ff]" />
                    <span className="relative">n8n</span>
                  </span>
                  .
                </>
              }
              description="The Next.js API route validates the campaign, enforces the daily limit, and forwards a predictable JSON payload. Your n8n workflow stays the source of truth for sending."
            />

            <ul className="mt-6 space-y-3">
              {checks.map((item) => (
                <li
                  key={item}
                  data-reveal
                  className="flex items-start gap-2.5 text-sm font-medium text-[#5c564a]"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-[#c5db8f] bg-[#edf7ce] text-[#4c5f0d]">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-2">
              {[
                { label: "TypeScript route", icon: Code2 },
                { label: "Webhook secret", icon: KeyRound },
                { label: "No database", icon: ShieldCheck },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <span key={item.label} className="tag">
                    <Icon className="size-3.5 text-[#ff5c35]" />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div
            data-reveal
            className="frame min-w-0 bg-[#fffdf8]/72 shadow-[0_24px_70px_rgba(54,45,29,0.1)]"
          >
            <div className="frame-inner overflow-hidden border border-[#e4dccd] bg-[#fffdf8]">
              <div className="flex items-center justify-between border-b border-[#ebe3d4] bg-[#faf6ed] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-lg border border-[#1d1b16] bg-[#d9f36b] text-[#1d1b16]">
                    <ServerCog className="size-3.5" />
                  </span>
                  <div>
                    <p className="text-[0.7rem] font-extrabold text-[#1d1b16]">
                      POST /api/send
                    </p>
                    <p className="text-[0.58rem] font-semibold text-[#968e80]">
                      Next.js route → n8n webhook
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-[#cfe89a] bg-[#f0f9d4] px-2 py-1 text-[0.55rem] font-bold text-[#4e5c12]">
                  typed
                </span>
              </div>

              <pre className="overflow-x-auto p-4 text-[0.66rem] leading-[1.75] text-[#514b40] sm:p-5 sm:text-[0.7rem]">
                <code>{`{
  "sender": {
    "name": "Ada from Mailsy",
    "email": "ada@studio.co"
  },
  "campaign": {
    "subject": "A quick idea for {{company}}",
    "body": "Hi {{firstName}}, I loved your work on {{researchArea}}…"
  },
  "recipients": [
    { "email": "maya@stanford.edu", "name": "Maya Chen" },
    { "email": "rohan@iitb.ac.in", "name": "Rohan Patel" }
  ],
  "source": "google-sheet"
}`}</code>
              </pre>

              <div className="border-t border-[#ebe3d4] bg-[#faf6ed] px-4 py-3">
                <div className="flex items-start gap-2 rounded-xl border border-[#e4dccd] bg-[#fffdf8] px-3 py-2.5">
                  <Webhook className="mt-0.5 size-3.5 shrink-0 text-[#ff5c35]" />
                  <p className="font-mono text-[0.58rem] leading-relaxed text-[#7c7466]">
                    N8N_WEBHOOK_URL=
                    <span className="text-[#b8401f]">
                      https://your-n8n.app/webhook/mailsy-send
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          data-reveal
          className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#ddd5c6] bg-[#fffdf8]/76 px-5 py-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm font-medium text-[#6c655a]">
            Want the exact webhook workflow? The repo includes an importable
            n8n JSON and a two-minute setup note.
          </p>
          <Link
            href="/compose"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#1d1b16] underline decoration-[#ff5c35] decoration-2 underline-offset-4"
          >
            <SplitHoverLabel text="Open the composer" /> <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
