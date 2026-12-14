"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GradientSplitPricing } from "@/components/pricing/gradient-split-pricing";
import { MobileGradientPricing } from "@/components/pricing/mobile-gradient-pricing";
import { UpgradeDialog } from "@/components/pricing/upgrade-dialog";
import type { Plan } from "@/lib/pricing";

export function GradientSplitPricingSection({
  header,
}: {
  header?: React.ReactNode;
}) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [open, setOpen] = useState(false);

  const handleSelectPlan = (plan: Plan) => {
    if (plan.id === "free") {
      router.push("/compose");
      return;
    }
    setSelectedPlan(plan);
    setOpen(true);
  };

  return (
    <>
      <div className="md:hidden">
        <MobileGradientPricing onSelectPlan={handleSelectPlan} header={header} />
      </div>
      <div className="hidden md:block">
        <GradientSplitPricing onSelectPlan={handleSelectPlan} header={header} />
      </div>
      <UpgradeDialog
        plan={selectedPlan}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
