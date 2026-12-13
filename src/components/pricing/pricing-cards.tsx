"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { formatInr, plans, type Plan } from "@/lib/pricing";
import { UpgradeDialog } from "@/components/pricing/upgrade-dialog";
import { SpotlightCard } from "@/components/site/spotlight-card";
import { cn } from "@/lib/utils";

export function PricingCards({ compact = false }: { compact?: boolean }) {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [open, setOpen] = useState(false);

  const openCheckout = (plan: Plan) => {
    setSelectedPlan(plan);
    setOpen(true);
  };

  return (
    <>
      <div
        className={cn(
          "grid gap-5",
          compact ? "md:grid-cols-3" : "lg:grid-cols-3 lg:gap-6",
        )}
      >
        {plans.map((plan) => (
          <div
            key={plan.id}
            data-reveal
            className={cn(
              "pay-frame h-full transition-transform duration-300 hover:-translate-y-1",
              plan.highlight && "pay-frame-featured",
            )}
          >
            <SpotlightCard
              as="div"
              style={
                {
                  "--spot-color": plan.highlight
                    ? "rgba(217, 243, 107, 0.45)"
                    : "rgba(255, 227, 217, 0.5)",
                } as React.CSSProperties
              }
              className={cn(
                "spotlight-card relative flex h-full flex-col overflow-hidden rounded-[calc(1.75rem-2px)] bg-[#fffdf8]",
                compact ? "p-6" : "p-6 sm:p-8",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-[#7c7466]">
                  {plan.name}
                </p>
                {plan.highlight ? (
                  <span className="rounded-full bg-[#1d1b16] px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.08em] text-[#d9f36b]">
                    Popular
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[2.65rem] font-extrabold leading-none tracking-[-0.05em] text-[#1d1b16]">
                  {formatInr(plan.price)}
                </span>
                <span className="text-xs font-semibold text-[#8b8375]">
                  {plan.cadence}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#6f6a5f]">
                {plan.description}
              </p>

              <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#e3dbcc] bg-[#faf6ed] px-3 py-1.5 text-xs font-extrabold text-[#1d1b16]">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    plan.highlight ? "bg-[#ff5c35]" : "bg-[#69a60b]",
                  )}
                />
                {plan.dailyLimit}
              </div>

              <div className="my-5 h-px bg-[#ede5d6]" />

              <ul className="flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-2.5 text-[0.84rem] font-medium text-[#4a453c]"
                  >
                    <span className="grid size-4 shrink-0 place-items-center rounded-full bg-[#e9f6be] text-[#3e4a06]">
                      <Check className="size-2.5" strokeWidth={3} />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                {plan.id === "free" ? (
                  <Link
                    href="/compose"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] text-sm font-bold text-[#fffdf8] transition-transform hover:-translate-y-0.5"
                  >
                    {plan.cta} <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCheckout(plan)}
                    className={cn(
                      "flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#1d1b16] text-sm font-bold transition-transform hover:-translate-y-0.5",
                      plan.highlight
                        ? "bg-[#d9f36b] text-[#1d1b16] shadow-[0_4px_0_rgba(29,27,22,0.14)]"
                        : "bg-[#fffdf8] text-[#1d1b16] hover:bg-[#faf6ed]",
                    )}
                  >
                    {plan.cta} <ArrowRight className="size-4" />
                  </button>
                )}
              </div>
            </SpotlightCard>
          </div>
        ))}
      </div>

      <UpgradeDialog
        plan={selectedPlan}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
