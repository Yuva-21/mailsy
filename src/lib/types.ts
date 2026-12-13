export type Recipient = {
  email: string;
  name: string;
  company: string;
  role: string;
  researchArea: string;
  extras: Record<string, string>;
};

export type CampaignSource = "manual" | "upload" | "google-sheet";

export type SendCampaignPayload = {
  sender: {
    name: string;
    email: string;
  };
  campaign: {
    subject: string;
    body: string;
  };
  recipients: Recipient[];
  source: CampaignSource;
};

export type QuotaState = {
  limit: number;
  used: number;
  remaining: number;
  date: string;
  resetsAt: string;
};

export type SendResult = {
  ok: boolean;
  mode: "live" | "simulated";
  accepted: number;
  remaining: number;
  message: string;
  webhookStatus?: number;
};
