export type Plan = {
  id: "free" | "pro" | "scale";
  name: string;
  price: number;
  cadence: string;
  description: string;
  dailyLimit: string;
  highlight?: boolean;
  features: string[];
  cta: string;
};

export const plans: Plan[] = [
  {
    id: "free",
    name: "Starter",
    price: 0,
    cadence: "forever",
    description: "Try Mailsy with your first sheet.",
    dailyLimit: "100 emails / day",
    features: [
      "CSV, XLSX & Google Sheets",
      "Merge tags & live preview",
      "n8n webhook handoff",
    ],
    cta: "Start free",
  },
  {
    id: "pro",
    name: "Pro",
    price: 1499,
    cadence: "/ month",
    description: "For teams running weekly outreach.",
    dailyLimit: "5,000 emails / day",
    highlight: true,
    features: [
      "Multiple sender identities",
      "Scheduled campaigns",
      "Priority webhook retries",
      "Campaign export reports",
    ],
    cta: "Upgrade to Pro",
  },
  {
    id: "scale",
    name: "Scale",
    price: 3999,
    cadence: "/ month",
    description: "For agencies with high-volume pipelines.",
    dailyLimit: "50,000 emails / day",
    features: [
      "Shared team templates",
      "Custom daily caps",
      "Dedicated onboarding",
      "SLA-backed support",
    ],
    cta: "Choose Scale",
  },
];

export const DAILY_LIMIT = 100;

export function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}
