import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles, X } from "lucide-react";
import { PricingCards } from "@/components/pricing/pricing-cards";
import { SectionHeading } from "@/components/landing/section-heading";
import { Faq } from "@/components/landing/faq";
import { PageReadySignal } from "@/components/site/page-ready-signal";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Start with 100 free emails a day. Compare Mailsy Starter, Pro, and Scale plans in INR.",
};

const comparison = [
  { feature: "Daily email limit", free: "100", pro: "5,000", scale: "50,000" },
  { feature: "CSV & XLSX import", free: true, pro: true, scale: true },
  { feature: "Google Sheets import", free: true, pro: true, scale: true },
  { feature: "Personalisation tags", free: true, pro: true, scale: true },
  { feature: "n8n webhook", free: true, pro: true, scale: true },
  { feature: "Scheduled campaigns", free: false, pro: true, scale: true },
  { feature: "Multiple sender identities", free: false, pro: true, scale: true },
  { feature: "Team seats", free: false, pro: false, scale: true },
  { feature: "Priority support", free: false, pro: true, scale: true },
];

function Cell({ value }: { value: boolean | string }) {
  if (typeof value === "string") {
    return <span className="text-sm font-bold text-[#1d1b16]">{value}</span>;
  }
  return value ? (
    <span className="mx-auto grid size-6 place-items-center rounded-full bg-[#e9f6be] text-[#46560e]">
      <Check className="size-3.5" strokeWidth={3} />
    </span>
  ) : (
    <span className="mx-auto grid size-6 place-items-center rounded-full bg-[#f1ecdf] text-[#a39b8c]">
      <X className="size-3.5" />
    </span>
  );
}

export default function PricingPage() {
  return (
    <>
      <section className="relative overflow-hidden pb-10 pt-12 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 line-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
        <div className="shell relative">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold text-[#7c7466] transition-colors hover:text-[#1d1b16]"
          >
            <ArrowLeft className="size-3.5" /> Back to Mailsy
          </Link>

          <div className="mt-6 flex flex-col items-center text-center">
            <span className="tag">
              <Sparkles className="size-3.5 text-[#ff5c35]" />
              Free forever, upgrade when you need volume
            </span>
            <h1 className="mt-5 max-w-3xl text-[#1d1b16]">
              Good outreach shouldn&apos;t need a{" "}
              <span className="relative inline-block">
                <span className="absolute inset-x-0 bottom-1 h-4 -rotate-1 rounded-full bg-[#d9f36b]" />
                <span className="relative">sales call.</span>
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-[0.98rem] leading-[1.75] text-[#6f6a5f] sm:text-[1.04rem]">
              Start with 100 emails a day free. Move up whenever your outbound
              volume grows.
            </p>
          </div>
        </div>
      </section>

      <section className="pb-8">
        <div className="shell">
          <PricingCards />
        </div>
      </section>

      <section className="section-pad">
        <div className="shell">
          <SectionHeading
            eyebrow="Compare at a glance"
            title="The differences that matter."
            description="No hidden send fees, no per-seat surprises. Just a daily ceiling that grows with your workflow."
            align="center"
          />

          <div
            data-reveal
            className="mt-8 overflow-hidden rounded-[1.8rem] border border-[#ddd5c6] bg-[#fffdf8]"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e9e1d3] bg-[#faf6ed]">
                    <th className="px-5 py-4 text-[0.64rem] font-bold uppercase tracking-[0.12em] text-[#938b7d]">
                      Feature
                    </th>
                    <th className="px-4 py-4 text-center text-[0.72rem] font-extrabold text-[#1d1b16]">
                      Starter
                    </th>
                    <th className="bg-[#f4f9e2] px-4 py-4 text-center text-[0.72rem] font-extrabold text-[#1d1b16]">
                      Pro
                    </th>
                    <th className="px-4 py-4 text-center text-[0.72rem] font-extrabold text-[#1d1b16]">
                      Scale
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((row, index) => (
                    <tr
                      key={row.feature}
                      className={
                        index !== comparison.length - 1
                          ? "border-b border-[#f0e9dc]"
                          : ""
                      }
                    >
                      <td className="px-5 py-3.5 text-[0.8rem] font-semibold text-[#565046]">
                        {row.feature}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Cell value={row.free} />
                      </td>
                      <td className="bg-[#fbfdf3] px-4 py-3.5 text-center">
                        <Cell value={row.pro} />
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Cell value={row.scale} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <Faq />
      <PageReadySignal />
    </>
  );
}
