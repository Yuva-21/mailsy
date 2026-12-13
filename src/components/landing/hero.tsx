"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import {
  ArrowRight,
  Check,
  CircleDashed,
  FileSpreadsheet,
  MailCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { ShaderGradientBackdrop } from "@/components/site/shader-gradient";
import { SplitHoverLabel } from "@/components/site/split-link";

const recipients = [
  {
    name: "Maya Chen",
    role: "Stanford · Neuroscience",
    initials: "MC",
    color: "#f3c9ff",
    status: "sent",
  },
  {
    name: "Rohan Patel",
    role: "IIT Bombay · Robotics",
    initials: "RP",
    color: "#c8e9ff",
    status: "sent",
  },
  {
    name: "Lena Fischer",
    role: "ETH Zürich · Climate",
    initials: "LF",
    color: "#d9f36b",
    status: "queued",
  },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(SplitText);

    const splits: SplitText[] = [];
    const context = gsap.context(() => {
      const headline = root.current?.querySelector<HTMLElement>("[data-hero='line']");
      const splitHeadline = headline
        ? SplitText.create(headline, {
            type: "words,chars",
            mask: "chars",
            smartWrap: true,
          })
        : null;
      if (splitHeadline) splits.push(splitHeadline);

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      timeline
        .from("[data-hero='eyebrow']", {
          y: 16,
          opacity: 0,
          duration: 0.65,
        })
        .from(
          splitHeadline ? splitHeadline.chars : "[data-hero='line'] > span",
          {
            yPercent: 115,
            rotateX: -75,
            opacity: 0,
            transformOrigin: "50% 100%",
            duration: 0.72,
            stagger: 0.018,
          },
          "-=0.35",
        )
        .from(
          "[data-hero='copy']",
          { y: 18, opacity: 0, duration: 0.7 },
          "-=0.5",
        )
        .from(
          "[data-hero='cta']",
          { y: 16, opacity: 0, duration: 0.6, stagger: 0.08 },
          "-=0.45",
        )
        .from(
          "[data-hero='visual']",
          {
            y: 42,
            opacity: 0,
            rotate: 2,
            scale: 0.97,
            duration: 1.05,
          },
          "-=0.85",
        )
        .from(
          "[data-hero='float']",
          {
            opacity: 0,
            scale: 0.7,
            y: 12,
            duration: 0.55,
            stagger: 0.12,
            ease: "back.out(1.8)",
          },
          "-=0.45",
        );

      gsap.to("[data-hero='orb-a']", {
        y: 34,
        x: -18,
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.2,
        },
      });
      gsap.to("[data-hero='orb-b']", {
        y: -42,
        x: 22,
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.4,
        },
      });
    }, root);

    return () => {
      splits.forEach((split) => split.revert());
      context.revert();
    };
  }, []);

  return (
    <section
      ref={root}
      className="relative overflow-hidden pb-16 pt-10 sm:pt-16 lg:pb-24 lg:pt-20"
    >
      <ShaderGradientBackdrop
        variant="hero"
        className="h-[46rem] opacity-80 [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%)]"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] line-grid opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <div
        data-hero="orb-a"
        className="hero-orb -left-24 top-12 size-72 bg-[#ffd9cc]/70 blur-3xl"
      />
      <div
        data-hero="orb-b"
        className="hero-orb -right-20 top-28 size-80 bg-[#dcefff]/80 blur-3xl"
      />

      <div className="shell relative grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8">
        <div className="relative z-10">
          <div
            data-hero="eyebrow"
            className="inline-flex items-center gap-2 rounded-full border border-[#d9d0bf] bg-[#fffdf8]/78 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.13em] text-[#615a4e] shadow-sm backdrop-blur"
          >
            <span className="grid size-5 place-items-center rounded-full bg-[#ff5c35] text-[#fffdf8]">
              <Sparkles className="size-3" />
            </span>
            The n8n-native outreach studio
          </div>

          <h1
            data-hero="line"
            className="mt-5 text-[#1d1b16] [perspective:700px]"
            aria-label="Cold email, without the coldness."
          >
            <span className="block pb-1">Cold email,</span>
            <span className="block pb-2">
              without the{" "}
              <span className="relative inline-block px-1">
                <span className="absolute inset-x-0 bottom-1 top-[22%] -rotate-1 rounded-xl bg-[#d9f36b]" />
                <span className="relative">coldness.</span>
              </span>
            </span>
          </h1>

          <p
            data-hero="copy"
            className="mt-6 max-w-[36rem] text-[1.02rem] leading-[1.75] text-[#655f53] sm:text-[1.08rem]"
          >
            Mailsy turns CSV, Excel, and Google Sheets into warm, personal email
            campaigns — then hands each one to your always-on n8n workflow. Write
            once. Every send still feels one-to-one.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              data-hero="cta"
              href="/compose"
              className="btn-primary group"
            >
              <SplitHoverLabel text="Compose a campaign" />
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              data-hero="cta"
              href="#how-it-works"
              className="btn-secondary group"
            >
              <SplitHoverLabel text="See how it works" />
              <span className="grid size-5 place-items-center rounded-full border border-[#1d1b16]/25 bg-[#fffdf8]">
                <Zap className="size-2.5" />
              </span>
            </a>
          </div>

          <div
            data-hero="cta"
            className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.72rem] font-semibold text-[#736c5f]"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="grid size-4 place-items-center rounded-full bg-[#e7f4bd] text-[#3f4b08]">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              100 emails / day free
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="grid size-4 place-items-center rounded-full bg-[#e7f4bd] text-[#3f4b08]">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              No card required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="grid size-4 place-items-center rounded-full bg-[#e7f4bd] text-[#3f4b08]">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              Your n8n, your data
            </span>
          </div>
        </div>

        <div data-hero="visual" className="relative z-10 lg:pl-3">
          <div className="pointer-events-none absolute -left-8 top-1/3 size-40 rounded-full bg-[#d9f36b]/45 blur-3xl" />
          <div className="frame relative mx-auto max-w-[33rem] bg-[#fffdf8]/72 shadow-[0_30px_90px_rgba(54,45,29,0.14)] backdrop-blur-sm">
            <div className="frame-inner overflow-hidden border border-[#e5dece] bg-[#fffdf8]">
              <div className="flex items-center justify-between gap-3 border-b border-[#ebe3d4] bg-[#faf6ed] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-lg border border-[#1d1b16] bg-[#ff5c35] text-white">
                    <MailCheck className="size-3.5" />
                  </span>
                  <div>
                    <p className="text-[0.72rem] font-extrabold leading-tight text-[#1d1b16]">
                      Spring researchers
                    </p>
                    <p className="text-[0.6rem] font-semibold text-[#9a9284]">
                      Campaign · 3 recipients
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe89a] bg-[#f0f9d4] px-2 py-1 text-[0.58rem] font-bold text-[#4e5c12]">
                  <span className="size-1.5 animate-pulse rounded-full bg-[#69a60b]" />
                  n8n live
                </span>
              </div>

              <div className="px-4 py-4 sm:px-5">
                <div className="rounded-xl border border-[#ebe3d4] bg-[#fbf8f1] px-3.5 py-3">
                  <p className="text-[0.56rem] font-bold uppercase tracking-[0.13em] text-[#9b9385]">
                    Subject
                  </p>
                  <p className="mt-1 truncate text-[0.82rem] font-semibold text-[#2e2b24]">
                    A quick idea for your climate lab, Maya
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-[0.58rem] font-bold uppercase tracking-[0.13em] text-[#9b9385]">
                    Personalisation preview
                  </p>
                  <span className="text-[0.58rem] font-bold text-[#7d7668]">
                    Auto-mapped
                  </span>
                </div>

                <div className="mt-2 overflow-hidden rounded-xl border border-[#ebe3d4]">
                  {recipients.map((person, index) => (
                    <div
                      key={person.name}
                      className={`flex items-center gap-3 px-3 py-2.5 ${
                        index !== recipients.length - 1
                          ? "border-b border-[#f0e9dc]"
                          : ""
                      }`}
                    >
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-full text-[0.6rem] font-extrabold text-[#2c2a24]"
                        style={{ backgroundColor: person.color }}
                      >
                        {person.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.73rem] font-bold text-[#2e2b24]">
                          {person.name}
                        </p>
                        <p className="truncate text-[0.6rem] font-medium text-[#968e80]">
                          {person.role}
                        </p>
                      </div>
                      {person.status === "sent" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf5c7] px-2 py-1 text-[0.55rem] font-bold text-[#4a5912]">
                          <Check className="size-2.5" strokeWidth={3} />
                          Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f2ecdf] px-2 py-1 text-[0.55rem] font-bold text-[#81796b]">
                          <CircleDashed className="size-2.5" />
                          Queued
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-[#ebe3d4] bg-[#fbf8f1] p-3.5">
                  <div className="flex items-center justify-between text-[0.62rem] font-bold">
                    <span className="text-[#6d6659]">Today&apos;s free quota</span>
                    <span className="text-[#2e2b24]">67 / 100</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7dfd1]">
                    <div className="h-full w-[67%] rounded-full bg-[#ff5c35]" />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-[0.58rem] font-semibold text-[#9b9385]">
                      Resets in 7h 12m
                    </p>
                    <span className="text-[0.56rem] font-bold text-[#c4492b]">
                      Upgrade for more
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            data-hero="float"
            className="floating absolute -left-2 top-16 hidden items-center gap-2 rounded-2xl border border-[#1d1b16] bg-[#d9f36b] px-3 py-2 shadow-[0_7px_0_rgba(29,27,22,0.12)] sm:flex"
          >
            <Workflow className="size-4" />
            <div>
              <p className="text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#4a4f1e]">
                Powered by
              </p>
              <p className="text-[0.72rem] font-extrabold leading-tight text-[#1d1b16]">
                n8n workflow
              </p>
            </div>
          </div>

          <div
            data-hero="float"
            className="floating-slow absolute -right-2 bottom-10 hidden items-center gap-2 rounded-2xl border border-[#1d1b16] bg-[#fffdf8] px-3 py-2 shadow-[0_7px_0_rgba(29,27,22,0.1)] sm:flex"
          >
            <span className="grid size-8 place-items-center rounded-full bg-[#ffe3d9] text-[#b8401f]">
              <FileSpreadsheet className="size-4" />
            </span>
            <div>
              <p className="text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#9a9284]">
                Imported
              </p>
              <p className="text-[0.72rem] font-extrabold leading-tight text-[#1d1b16]">
                248 rows mapped
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
