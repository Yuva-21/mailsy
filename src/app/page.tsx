import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing/hero";
import { ToolMarquee } from "@/components/landing/tool-marquee";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { HowItWorks } from "@/components/landing/how-it-works";
import { IntegrationSection } from "@/components/landing/integration-section";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { PricingCards } from "@/components/pricing/pricing-cards";
import { SectionHeading } from "@/components/landing/section-heading";
import { SplitHoverLabel } from "@/components/site/split-link";
import { PageReadySignal } from "@/components/site/page-ready-signal";

export default function Home() {
  return (
    <>
      <Hero />
      <ToolMarquee />
      <FeatureGrid />
      <HowItWorks />
      <IntegrationSection />

      <section className="section-pad border-t border-[#ddd5c6]/70 bg-[#fffdf8]/40">
        <div className="shell">
          <SectionHeading
            eyebrow="Simple pricing"
            title={
              <>
                Start free.{" "}
                <span className="relative inline-block">
                  <span className="absolute inset-x-0 bottom-1 h-3 -rotate-1 rounded-full bg-[#d9f36b]" />
                  <span className="relative">Grow when it works.</span>
                </span>
              </>
            }
            description="Every workspace starts with 100 emails a day. Upgrade anytime when your outreach scales."
            align="center"
          />
          <div className="mt-10">
            <PricingCards compact />
          </div>

          <div data-reveal className="mt-8 text-center">
            <Link
              href="/pricing"
              className="split-hover-link inline-flex items-center gap-1.5 text-sm font-bold text-[#1d1b16] underline decoration-[#ff5c35] decoration-2 underline-offset-4"
            >
              <SplitHoverLabel text="Compare every plan in detail" /> <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <Faq />
      <FinalCta />
      <PageReadySignal />
    </>
  );
}
