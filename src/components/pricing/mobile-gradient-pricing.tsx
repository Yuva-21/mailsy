"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, LockOpen, Sparkles } from "lucide-react";
import { formatInr, plans, type Plan } from "@/lib/pricing";

const MOBILE_CARD_THEMES = [
  {
    bg: "bg-[#f7f3ea] text-[#1d1b16] border-[#d8d0c1]",
    strip: "from-[#d8d0c1] via-[#ff9b7a] to-[#ff5c35]",
    badge: "bg-[#efe8d9] text-[#4f4a40] border-[#d8d0c1]",
    checkBg: "bg-[#e9f6be] text-[#3e4a06]",
    muted: "text-[#6f6a5f]",
    divider: "bg-[#e3dbcc]",
    cta: "bg-[#1d1b16] text-[#fffdf8] border-[#1d1b16]",
    badgeLabel: "Free forever",
  },
  {
    bg: "bg-[#141210] text-[#fffdf8] border-[#2e2924] shadow-[0_20px_50px_rgba(20,18,16,0.22)]",
    strip: "from-[#ff5c35] via-[#ff9f5a] to-[#d9f36b]",
    badge: "bg-[#d9f36b] text-[#141210] border-[#d9f36b]",
    checkBg: "bg-[#d9f36b]/20 text-[#d9f36b]",
    muted: "text-[#b8b0a2]",
    divider: "bg-[#2e2924]",
    cta: "bg-[#d9f36b] text-[#141210] border-[#d9f36b]",
    badgeLabel: "Most popular",
  },
  {
    bg: "bg-[#efe8d9] text-[#1d1b16] border-[#d5cbb8]",
    strip: "from-[#ff5c35] via-[#d9f36b] to-[#1d1b16]",
    badge: "bg-[#fffdf8] text-[#1d1b16] border-[#d5cbb8]",
    checkBg: "bg-[#1d1b16] text-[#fffdf8]",
    muted: "text-[#5c564a]",
    divider: "bg-[#ddd3c0]",
    cta: "bg-[#fffdf8] text-[#1d1b16] border-[#1d1b16]",
    badgeLabel: "High volume",
  },
] as const;

export function MobileGradientPricing({
  onSelectPlan,
  header,
}: {
  onSelectPlan?: (plan: Plan) => void;
  header?: React.ReactNode;
}) {
  const [activeId, setActiveId] = useState<Plan["id"]>("pro");

  return (
    <section className="py-10">
      <div className="shell space-y-6">
        {header ? <div className="text-center">{header}</div> : null}

        {/* Bright aurora intro card */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[1.75rem] border border-[#1d1b16]/12 bg-gradient-to-br from-[#f7f3ea] via-[#ffd7be] to-[#ff6f47] p-6 text-center shadow-[0_18px_45px_rgba(255,92,53,0.16)]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1d1b16]/15 bg-[#fffdf8]/80 px-3 py-1 text-[0.64rem] font-bold uppercase tracking-[0.12em] text-[#1d1b16] backdrop-blur-md">
            <LockOpen className="size-3 text-[#ff5c35]" />
            Free Plan Limits Reached
          </span>
          <h3 className="mt-3 text-[1.45rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#1d1b16]">
            Scale your outreach without changing your workflow.
          </h3>
          <p className="mt-2 text-[0.8rem] leading-relaxed text-[#180804]/80">
            Keep your Google Sheets and n8n setup. Pick the daily sending tier
            that fits your team.
          </p>
        </motion.div>

        {/* Interactive pill switcher */}
        <div className="flex rounded-full border border-[#ddd5c6] bg-[#faf6ed] p-1">
          {plans.map((plan) => {
            const active = activeId === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => {
                  setActiveId(plan.id);
                  document
                    .getElementById(`mobile-plan-${plan.id}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className={`relative flex-1 rounded-full py-2 text-[0.76rem] font-bold transition-colors ${
                  active ? "text-[#fffdf8]" : "text-[#6f685b]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobile-pricing-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#1d1b16]"
                  />
                ) : null}
                <span className="relative z-10">{plan.name}</span>
              </button>
            );
          })}
        </div>

        {/* Spring-animated stacked plan cards */}
        <div className="space-y-4">
          {plans.map((plan, index) => {
            const theme = MOBILE_CARD_THEMES[index];
            const isSelected = activeId === plan.id;
            return (
              <motion.div
                key={plan.id}
                id={`mobile-plan-${plan.id}`}
                initial={{ opacity: 0, y: 26, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 24,
                  delay: index * 0.06,
                }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setActiveId(plan.id)}
                className={`overflow-hidden rounded-[1.75rem] border transition-shadow ${
                  theme.bg
                } ${
                  isSelected
                    ? "ring-2 ring-[#ff5c35] ring-offset-2 ring-offset-[#f7f3ea]"
                    : ""
                }`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${theme.strip}`} />

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.7rem] font-bold opacity-60">
                        0{index + 1}
                      </span>
                      <h4 className="text-[1.2rem] font-extrabold tracking-[-0.025em]">
                        {plan.name}
                      </h4>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.08em] ${theme.badge}`}
                    >
                      {plan.highlight ? <Sparkles className="size-2.5" /> : null}
                      {theme.badgeLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-[2.1rem] font-extrabold leading-none tracking-[-0.04em]">
                      {formatInr(plan.price)}
                    </span>
                    <span className={`text-xs font-semibold ${theme.muted}`}>
                      {plan.cadence}
                    </span>
                  </div>

                  <p className={`mt-2 text-[0.78rem] leading-relaxed ${theme.muted}`}>
                    {plan.description} ·{" "}
                    <span className="font-bold">{plan.dailyLimit}</span>
                  </p>

                  <div className={`my-4 h-px ${theme.divider}`} />

                  <ul className="space-y-2">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2.5 text-[0.8rem] font-medium"
                      >
                        <span
                          className={`grid size-4 shrink-0 place-items-center rounded-full ${theme.checkBg}`}
                        >
                          <Check className="size-2.5" strokeWidth={3} />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(plan.id);
                      onSelectPlan?.(plan);
                    }}
                    className={`mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border text-[0.82rem] font-bold transition-transform active:scale-[0.98] ${theme.cta}`}
                  >
                    {plan.cta}
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
