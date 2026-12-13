import {
  ArrowUpRight,
  Check,
  FileSpreadsheet,
  Gauge,
  Sheet,
  Sparkles,
  Workflow,
  WandSparkles,
} from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { SpotlightCard } from "@/components/site/spotlight-card";
import { SplitHoverLabel } from "@/components/site/split-link";

const sheetRows = [
  { name: "Maya Chen", email: "maya@stanford.edu", tag: "Neuroscience" },
  { name: "Rohan Patel", email: "rohan@iitb.ac.in", tag: "Robotics" },
  { name: "Lena Fischer", email: "lena@ethz.ch", tag: "Climate" },
];

export function FeatureGrid() {
  return (
    <section id="features" className="section-pad relative">
      <div className="shell">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Built for the boring parts"
            title={
              <>
                Everything between{" "}
                <span className="relative whitespace-nowrap">
                  <span className="absolute inset-x-0 bottom-1 h-3 -rotate-1 rounded-full bg-[#d9f36b]" />
                  <span className="relative">&ldquo;I have a list&rdquo;</span>
                </span>{" "}
                and &ldquo;that actually felt personal.&rdquo;
              </>
            }
            description="Mailsy handles the stitching: clean imports, merge tags, quota guardrails, and a clean handoff to the workflow that already works for you."
          />
          <div data-reveal className="shrink-0">
            <span className="tag">
              <Sparkles className="size-3.5 text-[#ff5c35]" />
              No new sending infrastructure
            </span>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <SpotlightCard
            data-reveal
            style={{ "--spot-color": "rgba(217, 243, 107, 0.75)" } as React.CSSProperties}
            className="scoop-card group p-6 md:col-span-2 lg:p-7"
          >
            <span className="scoop-badge" style={{ background: "#d9f36b" }}>
              <FileSpreadsheet className="size-4" />
            </span>
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
              <div>
                <p className="eyebrow text-[#827b6e]">Import without the cleanup</p>
                <h3 className="mt-3 max-w-md text-[#1d1b16]">
                  Bring the list. Any list.
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6f6a5f]">
                  Drop a CSV or Excel file, or paste a public Google Sheet link.
                  Mailsy maps common headers, skips duplicates, and flags rows
                  without a valid email before anything gets sent.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {["CSV", "XLSX", "Google Sheets"].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#ddd5c6] bg-[#f7f3ea] px-2.5 py-1 text-[0.68rem] font-bold text-[#5e584c]"
                    >
                      <Check className="size-2.5 text-[#5f800f]" strokeWidth={3} />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e3dbcc] bg-[#fbf8f1] shadow-[0_14px_40px_rgba(54,45,29,0.08)] lg:mr-10 lg:mt-3">
                <div className="flex items-center justify-between border-b border-[#e8e0d1] px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <Sheet className="size-3.5 text-[#4f6c0c]" />
                    <span className="text-[0.68rem] font-bold text-[#4e493f]">
                      spring-leads.xlsx
                    </span>
                  </div>
                  <span className="rounded-full bg-[#e9f6be] px-2 py-0.5 text-[0.55rem] font-bold text-[#4c5b10]">
                    248 rows
                  </span>
                </div>
                <div className="grid grid-cols-[1.2fr_1.5fr_0.8fr] border-b border-[#eee7d9] bg-[#f4efe4] px-3.5 py-2 text-[0.52rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                  <span>Name</span>
                  <span>Email</span>
                  <span>Field</span>
                </div>
                {sheetRows.map((row, index) => (
                  <div
                    key={row.email}
                    className={`grid grid-cols-[1.2fr_1.5fr_0.8fr] items-center px-3.5 py-2.5 text-[0.65rem] ${
                      index !== sheetRows.length - 1
                        ? "border-b border-[#f0e9dc]"
                        : ""
                    }`}
                  >
                    <span className="font-bold text-[#38342c]">{row.name}</span>
                    <span className="truncate text-[#8e8678]">{row.email}</span>
                    <span className="truncate text-[#6f6a5f]">{row.tag}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 px-3.5 py-2.5 text-[0.58rem] font-semibold text-[#857d6f]">
                  <span className="size-1.5 rounded-full bg-[#69a60b]" />
                  Headers mapped automatically
                </div>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            data-reveal
            style={{ "--spot-color": "rgba(205, 186, 255, 0.7)" } as React.CSSProperties}
            className="scoop-card group p-6 lg:p-7"
          >
            <span className="scoop-badge" style={{ background: "#e8dcff" }}>
              <WandSparkles className="size-4" />
            </span>
            <p className="eyebrow pr-14 text-[#827b6e]">Personalisation</p>
            <h3 className="mt-3 pr-10 text-[#1d1b16]">Write once. Sound like you.</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#6f6a5f]">
              Use friendly merge tags for names, roles, labs, or companies. The
              preview updates live, so nothing feels like a mail merge.
            </p>
            <div className="mt-5 space-y-2.5">
              <div className="rounded-xl border border-[#e9e1d3] bg-[#f7f3ea] px-3 py-2.5 text-[0.72rem] leading-relaxed text-[#5b554a]">
                Hi{" "}
                <span className="rounded-md bg-[#d9f36b] px-1.5 py-0.5 font-bold text-[#303708]">
                  {"{{firstName}}"}
                </span>
                , I loved your work on{" "}
                <span className="rounded-md bg-[#ffe3d9] px-1.5 py-0.5 font-bold text-[#7e2d16]">
                  {"{{researchArea}}"}
                </span>
                …
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["{{name}}", "{{company}}", "{{role}}"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#ddd5c6] bg-[#fffdf8] px-2 py-1 font-mono text-[0.6rem] font-semibold text-[#756e61]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            data-reveal
            style={{ "--spot-color": "rgba(255, 196, 173, 0.75)" } as React.CSSProperties}
            className="scoop-card group p-6 lg:p-7"
          >
            <span className="scoop-badge" style={{ background: "#ffd9cc" }}>
              <Workflow className="size-4" />
            </span>
            <p className="eyebrow pr-14 text-[#827b6e]">Your automation</p>
            <h3 className="mt-3 pr-10 text-[#1d1b16]">n8n sends. You relax.</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#6f6a5f]">
              Mailsy posts a clean JSON payload to your webhook. Your workflow
              stays in charge of Gmail, Gemini, tracking, and retries.
            </p>
            <div className="mt-5 rounded-xl border border-[#1d1b16] bg-[#1d1b16] p-3.5 font-mono text-[0.62rem] leading-relaxed text-[#d8d1c3]">
              <p className="text-[#9b9385]">POST /webhook/mailsy-send</p>
              <p className="mt-1 text-[#d9f36b]">200 OK</p>
              <p className="text-[#c9c2b2]">3 messages queued</p>
            </div>
          </SpotlightCard>

          <SpotlightCard
            data-reveal
            style={{ "--spot-color": "rgba(185, 232, 255, 0.75)" } as React.CSSProperties}
            className="scoop-card group flex flex-col justify-between p-6 md:col-span-2 lg:p-7"
          >
            <span className="scoop-badge" style={{ background: "#c8ecff" }}>
              <Gauge className="size-4" />
            </span>
            <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="eyebrow text-[#827b6e]">A gentle guardrail</p>
                <h3 className="mt-3 text-[#1d1b16]">
                  100 emails a day. Zero accidental spam.
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#6f6a5f]">
                  Every workspace gets a daily ceiling so a typo can&apos;t turn
                  into a reputation problem. Need more? The upgrade screen is
                  ready — payments are a front-end preview in this version.
                </p>
              </div>
              <div className="relative mx-auto grid size-28 place-items-center sm:mx-0 sm:mr-12 sm:mt-4">
                <div className="quota-ring absolute inset-0 rounded-full" style={{ "--value": 67 } as React.CSSProperties} />
                <div className="relative grid size-[5.6rem] place-items-center rounded-full border border-[#e3dbcc] bg-[#fffdf8] text-center">
                  <div>
                    <p className="text-[1.6rem] font-extrabold leading-none tracking-[-0.05em] text-[#1d1b16]">
                      67
                    </p>
                    <p className="mt-0.5 text-[0.52rem] font-bold uppercase tracking-[0.1em] text-[#998f80]">
                      of 100
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#ebe3d4] pt-4">
              <p className="text-[0.68rem] font-semibold text-[#8b8375]">
                Resets daily at midnight, local time
              </p>
              <a
                href="/pricing"
                className="inline-flex items-center gap-1.5 text-[0.7rem] font-bold text-[#1d1b16] underline decoration-[#ff5c35] decoration-2 underline-offset-4"
              >
                <SplitHoverLabel text="See plans" /> <ArrowUpRight className="size-3" />
              </a>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
