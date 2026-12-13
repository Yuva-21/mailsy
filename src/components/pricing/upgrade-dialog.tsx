"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CreditCard,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatInr, type Plan } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type UpgradeDialogProps = {
  plan: Plan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UpgradeDialog({ plan, open, onOpenChange }: UpgradeDialogProps) {
  const [step, setStep] = useState<"form" | "done">("form");
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setStep("form");
        setCard("");
        setExpiry("");
        setCvc("");
        setName("");
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [open]);

  if (!plan) return null;

  const formatCard = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  };

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
  };

  const canSubmit = card.replace(/\s/g, "").length >= 12 && expiry.length >= 4 && cvc.length >= 3;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-lenis-prevent
        className="max-h-[calc(100dvh-1.5rem)] max-w-[min(94vw,34rem)] overflow-y-auto rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] p-0 shadow-[0_40px_120px_rgba(54,45,29,0.25)]"
      >
        <div className="relative overflow-hidden border-b border-[#e5dece] bg-gradient-to-br from-[#fff2ea] via-[#fffdf8] to-[#eef8c8] px-6 pb-5 pt-6">
          <div className="absolute -right-8 -top-12 size-36 rounded-full bg-[#d9f36b]/60 blur-2xl" />
          <div className="relative flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-full border border-[#1d1b16] bg-[#1d1b16] text-[#fffdf8]">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#8b8375]">
                Checkout preview
              </p>
              <DialogTitle className="mt-1 text-[1.55rem] font-extrabold tracking-[-0.03em] text-[#1d1b16]">
                Upgrade to {plan.name}
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="relative mt-3 text-sm leading-relaxed text-[#6f6a5f]">
            {plan.dailyLimit} · {formatInr(plan.price)} {plan.cadence}. Preview checkout — no card is charged.
          </DialogDescription>
        </div>

        {step === "done" ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full border border-[#1d1b16] bg-[#d9f36b] text-[#1d1b16]">
              <Check className="size-7" strokeWidth={3} />
            </span>
            <h3 className="mt-5 text-xl font-extrabold tracking-[-0.03em] text-[#1d1b16]">
              You found the checkout preview.
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#6f6a5f]">
              The payment gateway is wired as UI only in this version. In the
              full product this is where Stripe or Razorpay would confirm your
              subscription and raise your daily limit.
            </p>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#1d1b16] px-5 text-sm font-bold text-[#fffdf8]"
            >
              Back to Mailsy <ArrowRight className="size-4" />
            </button>
          </div>
        ) : (
          <form
            className="space-y-4 px-6 py-6"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSubmit) return;
              setStep("done");
            }}
          >
            <div className="flex items-center justify-between rounded-2xl border border-[#e5dece] bg-[#f7f3ea] px-4 py-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#8b8375]">
                  {plan.name} plan
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1d1b16]">
                  {plan.dailyLimit}
                </p>
              </div>
              <p className="text-2xl font-extrabold tracking-[-0.03em] text-[#1d1b16]">
                {formatInr(plan.price)}
                <span className="text-xs font-semibold text-[#8b8375]">
                  {plan.price === 0 ? "" : "/mo"}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#d9f36b] bg-[#f5fadf] px-3 py-2 text-[0.72rem] font-semibold leading-snug text-[#5e641f]">
              <LockKeyhole className="size-3.5 shrink-0" />
              Demo mode: this form does not process payments.
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1.5 block text-xs font-bold text-[#4f4a40]"
                >
                  Name on card
                </label>
                <input
                  id="checkout-name"
                  className="field"
                  placeholder="Ada Lovelace"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="cc-name"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-card"
                  className="mb-1.5 block text-xs font-bold text-[#4f4a40]"
                >
                  Card number
                </label>
                <div className="relative">
                  <input
                    id="checkout-card"
                    className="field pr-11"
                    placeholder="4242 4242 4242 4242"
                    value={card}
                    onChange={(event) => setCard(formatCard(event.target.value))}
                    inputMode="numeric"
                    autoComplete="cc-number"
                  />
                  <CreditCard className="absolute right-3 top-1/2 size-5 -translate-y-1/2 text-[#a39b8c]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="checkout-expiry"
                    className="mb-1.5 block text-xs font-bold text-[#4f4a40]"
                  >
                    Expiry
                  </label>
                  <input
                    id="checkout-expiry"
                    className="field"
                    placeholder="MM / YY"
                    value={expiry}
                    onChange={(event) =>
                      setExpiry(formatExpiry(event.target.value))
                    }
                    inputMode="numeric"
                    autoComplete="cc-exp"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-cvc"
                    className="mb-1.5 block text-xs font-bold text-[#4f4a40]"
                  >
                    CVC
                  </label>
                  <input
                    id="checkout-cvc"
                    className="field"
                    placeholder="123"
                    value={cvc}
                    onChange={(event) =>
                      setCvc(event.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    inputMode="numeric"
                    autoComplete="cc-csc"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className={cn(
                "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1d1b16] text-sm font-bold text-[#fffdf8] transition",
                canSubmit
                  ? "hover:-translate-y-0.5 hover:bg-[#2b2821]"
                  : "cursor-not-allowed opacity-45",
              )}
            >
              <BadgeCheck className="size-4" />
              Preview subscription
            </button>
            <p className="text-center text-[0.68rem] leading-relaxed text-[#938b7d]">
              UI-only checkout · No backend, no charge, no card storage.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
