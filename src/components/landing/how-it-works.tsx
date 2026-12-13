import {
  ArrowRight,
  Check,
  FileUp,
  Mail,
  PenLine,
  Send,
  Sheet,
  Sparkles,
  Workflow,
} from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { SpotlightCard } from "@/components/site/spotlight-card";
import { SplitHoverLabel } from "@/components/site/split-link";
import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Bring your audience",
    description:
      "Upload a spreadsheet or connect a public Google Sheet. Mailsy maps the headers and keeps the fields you actually need.",
    icon: FileUp,
    tint: "#d9f36b",
  },
  {
    number: "02",
    title: "Write the note",
    description:
      "One subject, one body, a few merge tags. Preview it with real rows before you commit. Nothing is sent by accident.",
    icon: PenLine,
    tint: "#e8dcff",
  },
  {
    number: "03",
    title: "Let n8n do the send",
    description:
      "Your daily limit is checked, the payload is handed to your webhook, and n8n sends each mail through Gmail.",
    icon: Send,
    tint: "#ffd9cc",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section-pad relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-35 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      <div className="shell relative">
        <SectionHeading
          eyebrow="Three steps, one calm workflow"
          title={
            <>
              From a messy sheet to{" "}
              <span className="relative inline-block">
                <span className="absolute inset-x-0 bottom-1 h-3 rotate-1 rounded-full bg-[#cdbaff]" />
                <span className="relative">sent</span>
              </span>{" "}
              in minutes.
            </>
          }
          description="No new inbox, no new CRM, no migration. Mailsy is the nice front door for the n8n workflow you already trust."
          align="center"
        />

        <div className="relative mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden border-t border-dashed border-[#bfb5a3] md:block" />
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <SpotlightCard
                key={step.number}
                data-reveal
                style={
                  {
                    "--spot-color":
                      index === 0
                        ? "rgba(217, 243, 107, 0.7)"
                        : index === 1
                          ? "rgba(205, 186, 255, 0.7)"
                          : "rgba(255, 196, 173, 0.72)",
                  } as React.CSSProperties
                }
                className={`scoop-card relative p-6 pt-14 lg:p-7 lg:pt-16 ${
                  index === 0 ? "md:col-span-2 lg:col-span-2" : ""
                }`}
              >
                <span
                  className="scoop-badge"
                  style={{ background: step.tint }}
                >
                  <Icon className="size-4" />
                </span>
                <span className="absolute left-6 top-5 text-[1.65rem] font-extrabold tracking-[-0.06em] text-[#ded5c6]">
                  {step.number}
                </span>
                <h3 className="text-[#1d1b16]">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#6f6a5f]">
                  {step.description}
                </p>
                {index === 0 ? (
                  <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-[#d6ccbb] bg-[#faf6ed]/80 px-3.5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e0d7c7] bg-[#fffdf8] text-[#5e6f18]">
                      <FileUp className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[0.72rem] font-extrabold text-[#3c382f]">
                        Drop a file or paste a link
                      </p>
                      <p className="mt-0.5 text-[0.62rem] font-semibold text-[#938b7d]">
                        Headers are mapped before the first send
                      </p>
                    </div>
                    <span className="ml-auto hidden rounded-full border border-[#cfe89a] bg-[#f0f9d4] px-2 py-1 text-[0.54rem] font-bold uppercase tracking-[0.08em] text-[#4e5c12] sm:inline-flex">
                      Auto-map
                    </span>
                  </div>
                ) : null}
                <div className="mt-5 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-[0.11em] text-[#8b8375]">
                  <span className="size-1.5 rounded-full bg-[#ff5c35]" />
                  {step.number === "01"
                    ? "CSV · XLSX · Sheets"
                    : step.number === "02"
                      ? "Merge tags · Live preview"
                      : "Webhook · Gmail · Quota"}
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        <div
          data-reveal
          className="mt-6 overflow-hidden rounded-[2rem] border border-[#1d1b16] bg-[#1d1b16] p-5 text-[#fffdf8] sm:p-7"
        >
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#fffdf8]/15 bg-[#fffdf8]/5 px-3 py-1.5 text-[0.62rem] font-bold uppercase tracking-[0.13em] text-[#d8d1c3]">
                <Workflow className="size-3.5 text-[#d9f36b]" />
                Under the hood
              </div>
              <h3 className="mt-4 max-w-md text-[#fffdf8]">
                Your workflow stays yours.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#bdb5a6]">
                Mailsy never asks for your Gmail password. It signs the payload
                and sends it to your n8n webhook. Swapping Gemini prompts,
                attachments, or follow-ups is still a workflow edit.
              </p>
              <Link
                href="/compose"
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#d9f36b] underline decoration-[#d9f36b]/40 underline-offset-4"
              >
                <SplitHoverLabel text="Try the composer" /> <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#fffdf8]/12 bg-[#242119] p-4 sm:p-5">
              <div className="flex items-center gap-1.5 pb-4">
                <span className="size-2 rounded-full bg-[#ff6b5b]" />
                <span className="size-2 rounded-full bg-[#ffd369]" />
                <span className="size-2 rounded-full bg-[#9bd85a]" />
                <span className="ml-auto font-mono text-[0.55rem] text-[#8d8578]">
                  mailsy → n8n
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-5 sm:items-center">
                {[
                  { label: "Payload", icon: Sheet, tone: "#d9f36b" },
                  { label: "Webhook", icon: Workflow, tone: "#e8dcff" },
                  { label: "Loop", icon: Sparkles, tone: "#ffe3d9" },
                  { label: "Gmail", icon: Mail, tone: "#c8ecff" },
                  { label: "Done", icon: Check, tone: "#d9f36b" },
                ].map((node, index) => {
                  const Icon = node.icon;
                  return (
                    <div key={node.label} className="relative">
                      <div className="flex items-center gap-2 rounded-xl border border-[#fffdf8]/12 bg-[#2d2a22] px-2.5 py-2 sm:flex-col sm:gap-1.5 sm:py-3">
                        <span
                          className="grid size-7 place-items-center rounded-lg text-[#1d1b16]"
                          style={{ background: node.tone }}
                        >
                          <Icon className="size-3.5" />
                        </span>
                        <span className="text-[0.62rem] font-bold text-[#e8e1d3]">
                          {node.label}
                        </span>
                      </div>
                      {index !== 4 ? (
                        <ArrowRight className="absolute -right-2 top-1/2 hidden size-3 -translate-y-1/2 text-[#6d6659] sm:block" />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 rounded-xl border border-[#fffdf8]/10 bg-[#1b1914] px-3 py-2.5 font-mono text-[0.6rem] leading-relaxed text-[#a49c8e]">
                <span className="text-[#d9f36b]">✓</span> 100 sends available ·{" "}
                <span className="text-[#ffb9a4]">0 duplicates</span> ·{" "}
                <span className="text-[#b9e8ff]">webhook healthy</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
