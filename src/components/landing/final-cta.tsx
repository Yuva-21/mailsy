import Link from "next/link";
import { ArrowRight, MailCheck, Sparkles } from "lucide-react";
import { ShaderGradientBackdrop } from "@/components/site/shader-gradient";
import { SplitHoverLabel } from "@/components/site/split-link";

export function FinalCta() {
  return (
    <section className="px-0 pb-4 sm:px-5 sm:pb-6">
      <div
        data-reveal
        className="shell relative overflow-hidden rounded-[2.5rem] border border-[#1d1b16] bg-[#ff5c35] px-6 py-12 text-[#fffdf8] sm:px-10 sm:py-16"
      >
        <ShaderGradientBackdrop variant="coral" />
        <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full border-[36px] border-[#d9f36b]/25" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#ffb49f]/40 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#fffdf8]/25 bg-[#fffdf8]/12 px-3 py-1.5 text-[0.64rem] font-bold uppercase tracking-[0.13em]">
              <Sparkles className="size-3.5 text-[#d9f36b]" />
              Your next 100 emails are on us
            </span>
            <h2 data-split-reveal className="mt-5 max-w-2xl text-[#fffdf8] [perspective:700px]">
              Make the next send feel like the first one.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#ffe7df] sm:text-base">
              Bring a list. Write a note. Let your n8n workflow do the rest.
              No new inbox, no card, no coldness.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/compose"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-5 text-sm font-bold text-[#fffdf8] shadow-[0_5px_0_rgba(29,27,22,0.16)] transition-transform hover:-translate-y-0.5"
              >
                <SplitHoverLabel text="Compose your first campaign" />
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#fffdf8]/40 bg-[#fffdf8]/10 px-5 text-sm font-bold text-[#fffdf8] backdrop-blur transition-colors hover:bg-[#fffdf8]/18"
              >
                <SplitHoverLabel text="Compare plans" />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[19rem]">
            <div className="rotate-2 rounded-[1.8rem] border border-[#1d1b16] bg-[#fffdf8] p-4 text-[#1d1b16] shadow-[0_16px_0_rgba(29,27,22,0.18)]">
              <div className="flex items-center gap-2 border-b border-[#ebe3d4] pb-3">
                <span className="grid size-8 place-items-center rounded-full bg-[#d9f36b]">
                  <MailCheck className="size-4" />
                </span>
                <div>
                  <p className="text-[0.72rem] font-extrabold">Campaign sent</p>
                  <p className="text-[0.58rem] font-semibold text-[#968e80]">
                    via your n8n workflow
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-2.5 text-[0.62rem]">
                {[
                  ["Recipients", "42 / 100"],
                  ["Personalised", "100%"],
                  ["Queued in n8n", "42"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-lg bg-[#f7f3ea] px-2.5 py-2"
                  >
                    <span className="font-semibold text-[#81796b]">{label}</span>
                    <span className="font-extrabold">{value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#cfe89a] bg-[#f0f9d4] px-2.5 py-2 text-[0.58rem] font-bold text-[#4e5c12]">
                <span className="size-1.5 rounded-full bg-[#69a60b]" />
                n8n accepted the payload
              </div>
            </div>
            <span className="absolute -right-5 -top-5 grid size-14 -rotate-12 place-items-center rounded-full border border-[#1d1b16] bg-[#d9f36b] text-center text-[0.55rem] font-extrabold leading-tight text-[#1d1b16] shadow-[0_5px_0_rgba(29,27,22,0.14)]">
              100
              <br />
              free
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
