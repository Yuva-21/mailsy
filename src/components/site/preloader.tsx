"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/site/logo";
import { pendingLoadingTasks } from "@/lib/loading-tasks";

const MIN_VISIBLE_MS = 420;
const MAX_WAIT_MS = 12000;
const EXIT_HOLD_MS = 180;
const HYDRATION_FALLBACK_MS = 2400;

function firstPaintImagesReady() {
  return Array.from(document.images).every((image) => {
    // Offscreen lazy assets should never hold the first paint hostage.
    if (image.loading === "lazy") return true;
    return image.complete;
  });
}

export function Preloader() {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let frame = 0;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    const startedAt = performance.now();

    // These are real readiness checks, not a timer. The bar and the logo fill
    // only advance as each piece of the app becomes usable.
    const checks = [
      () => (document.fonts ? document.fonts.status === "loaded" : true),
      firstPaintImagesReady,
      () =>
        Boolean(
          (window as Window & { __mailsyPageReady?: string }).__mailsyPageReady,
        ) || performance.now() - startedAt >= HYDRATION_FALLBACK_MS,
      () => pendingLoadingTasks() === 0,
      () => document.readyState === "complete",
    ];

    const finish = () => {
      if (finished) return;
      finished = true;
      setProgress(100);
      exitTimer = setTimeout(() => setExiting(true), EXIT_HOLD_MS);
    };

    const tick = () => {
      if (finished) return;

      const now = performance.now();
      const completed = checks.reduce(
        (count, check) => count + (check() ? 1 : 0),
        0,
      );
      const target = Math.round((completed / checks.length) * 100);

      setProgress((current) => {
        const next = Math.max(current, Math.min(target, 97));
        return next === current ? current : next;
      });

      const ready = completed === checks.length;
      if (
        (ready && now - startedAt >= MIN_VISIBLE_MS) ||
        now - startedAt >= MAX_WAIT_MS
      ) {
        finish();
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      finished = true;
      cancelAnimationFrame(frame);
      if (exitTimer) clearTimeout(exitTimer);
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (dismissed) return null;

  return (
    <AnimatePresence onExitComplete={() => setDismissed(true)}>
      {!exiting ? (
        <motion.div
          key="mailsy-preloader"
          data-mailsy-preloader
          role="status"
          aria-live="polite"
          aria-label="Loading Mailsy"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            filter: "blur(6px)",
            transition: { duration: 0.38, ease: "easeInOut" },
          }}
          className="fixed inset-0 z-[100] h-dvh w-screen overflow-hidden bg-[#f7f3ea] select-none"
        >
          {/* Four-pixel progress line, left to right */}
          <div className="absolute inset-x-0 top-0 z-10 h-1 bg-[#1d1b16]/10">
            <div
              className="h-full bg-[#ff5c35]"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Soft paper glow */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_38%,#fffdf8_0%,transparent_72%)]" />

          <div className="absolute inset-0 grid place-items-center px-6">
            <div className="flex flex-col items-center">
              {/* Logo fills from the bottom up as the app becomes ready */}
              <div className="relative origin-center scale-[2.05] sm:scale-[2.35]">
                <div className="opacity-[0.13] grayscale" aria-hidden="true">
                  <Logo />
                </div>
                <div
                  className="absolute inset-0"
                  style={{ clipPath: `inset(${100 - progress}% 0 0 0)` }}
                  aria-hidden="true"
                >
                  <Logo />
                </div>
              </div>

              <div className="mt-10 flex items-center gap-2.5 rounded-full border border-[#1d1b16]/10 bg-[#fffdf8]/80 px-4 py-1.5 shadow-sm backdrop-blur">
                <span
                  className={`size-1.5 rounded-full ${
                    progress >= 100
                      ? "bg-[#d9f36b]"
                      : "animate-pulse bg-[#ff5c35]"
                  }`}
                />
                <span className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[#938b7d]">
                  {progress >= 100 ? "Ready" : "Loading"}
                </span>
                <span className="font-mono text-[0.68rem] font-extrabold tabular-nums text-[#1d1b16]">
                  {String(progress).padStart(2, "0")}%
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
