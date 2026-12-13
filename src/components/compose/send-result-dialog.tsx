"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  MailCheck,
  RotateCcw,
  Sparkles,
  Workflow,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SendResult } from "@/lib/types";

const confetti = [
  { left: "10%", delay: "0ms", color: "#ff5c35" },
  { left: "24%", delay: "120ms", color: "#d9f36b" },
  { left: "40%", delay: "40ms", color: "#cdbaff" },
  { left: "58%", delay: "180ms", color: "#b9e8ff" },
  { left: "74%", delay: "90ms", color: "#ffcf69" },
  { left: "88%", delay: "220ms", color: "#ff5c35" },
];

export function SendResultDialog({
  result,
  open,
  onOpenChange,
  onReset,
}: {
  result: SendResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset: () => void;
}) {
  if (!result) return null;

  const live = result.mode === "live";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(94vw,30rem)] overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] p-0 shadow-[0_40px_120px_rgba(54,45,29,0.25)]">
        <div className="relative overflow-hidden px-6 pb-6 pt-8 text-center">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#eef9c9] to-transparent" />
          {confetti.map((piece, index) => (
            <span
              key={index}
              className="pointer-events-none absolute top-2 size-2 rounded-[2px]"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animation: `confetti-fall 1400ms ${piece.delay} ease-out both`,
              }}
            />
          ))}

          <span className="relative mx-auto grid size-16 place-items-center rounded-full border border-[#1d1b16] bg-[#d9f36b] text-[#1d1b16] shadow-[0_5px_0_rgba(29,27,22,0.14)]">
            <MailCheck className="size-7" strokeWidth={2.3} />
          </span>

          <DialogTitle className="relative mt-5 text-[1.7rem] font-extrabold leading-tight tracking-[-0.04em] text-[#1d1b16]">
            {live ? "Your workflow has it." : "Demo send complete."}
          </DialogTitle>
          <DialogDescription className="relative mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#6f6a5f]">
            {live
              ? `${result.accepted} ${result.accepted === 1 ? "email was" : "emails were"} handed to n8n. Your workflow is in charge of the rest.`
              : result.message}
          </DialogDescription>

          <div className="relative mt-6 grid grid-cols-3 gap-2">
            {[
              ["Queued", String(result.accepted)],
              ["Mode", live ? "n8n" : "Demo"],
              ["Left today", String(result.remaining)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-[#e6dece] bg-[#f7f3ea] px-2 py-3"
              >
                <p className="text-[0.56rem] font-bold uppercase tracking-[0.1em] text-[#9a9284]">
                  {label}
                </p>
                <p className="mt-1 text-[0.95rem] font-extrabold text-[#1d1b16]">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {!live ? (
            <div className="relative mt-4 flex items-start gap-2 rounded-xl border border-[#f1c7b9] bg-[#fff0ea] px-3 py-2.5 text-left">
              <Workflow className="mt-0.5 size-4 shrink-0 text-[#b8401f]" />
              <p className="text-[0.68rem] leading-relaxed text-[#8a4430]">
                Add <code className="font-mono font-bold">N8N_WEBHOOK_URL</code>{" "}
                to <code className="font-mono font-bold">.env.local</code> to
                turn this into a real handoff. Nothing was emailed in demo mode.
              </p>
            </div>
          ) : null}

          <div className="relative mt-6 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#1d1b16] text-sm font-bold text-[#fffdf8] transition-transform hover:-translate-y-0.5"
            >
              <Check className="size-4" /> Done
            </button>
            <button
              type="button"
              onClick={() => {
                onReset();
                onOpenChange(false);
              }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[#1d1b16] text-sm font-bold text-[#1d1b16] transition-colors hover:bg-[#f4efe4]"
            >
              <RotateCcw className="size-3.5" /> New campaign
            </button>
          </div>

          <Link
            href="/pricing"
            className="relative mt-4 inline-flex items-center gap-1.5 text-[0.68rem] font-bold text-[#7c7466] underline decoration-[#ff5c35] underline-offset-4"
          >
            <Sparkles className="size-3" /> Need more than 100 a day? See plans
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
