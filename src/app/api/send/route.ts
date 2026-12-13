import { isValidEmail } from "@/lib/recipients";
import { readQuota, writeQuota } from "@/lib/quota";
import type { CampaignSource, Recipient, SendCampaignPayload } from "@/lib/types";

export const maxDuration = 30;

const MAX_BODY_LENGTH = 40_000;

function text(value: unknown, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function sanitizeRecipient(input: unknown): Recipient | null {
  if (!input || typeof input !== "object") return null;
  const source = input as Record<string, unknown>;
  const email = text(source.email, 320).toLowerCase();
  if (!isValidEmail(email)) return null;

  const rawExtras =
    source.extras && typeof source.extras === "object"
      ? (source.extras as Record<string, unknown>)
      : {};
  const extras: Record<string, string> = {};

  Object.entries(rawExtras)
    .slice(0, 30)
    .forEach(([key, value]) => {
      const safeKey = text(key, 80);
      if (safeKey) extras[safeKey] = text(value, 500);
    });

  return {
    email,
    name: text(source.name, 200),
    company: text(source.company, 200),
    role: text(source.role, 200),
    researchArea: text(source.researchArea, 300),
    extras,
  };
}

export async function POST(request: Request) {
  let body: Partial<SendCampaignPayload>;

  try {
    body = (await request.json()) as Partial<SendCampaignPayload>;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const senderName = text(body.sender?.name, 120);
  const senderEmail = text(body.sender?.email, 320).toLowerCase();
  const subject = text(body.campaign?.subject, 300);
  const bodyText = text(body.campaign?.body, MAX_BODY_LENGTH);
  const source = (body.source ?? "manual") as CampaignSource;
  const recipientsInput = Array.isArray(body.recipients) ? body.recipients : [];

  if (!senderName) {
    return Response.json({ error: "Add a sender name." }, { status: 400 });
  }
  if (!isValidEmail(senderEmail)) {
    return Response.json({ error: "Add a valid sender email." }, { status: 400 });
  }
  if (!subject) {
    return Response.json({ error: "Add an email subject." }, { status: 400 });
  }
  if (!bodyText) {
    return Response.json({ error: "Add an email body." }, { status: 400 });
  }
  if (!["manual", "upload", "google-sheet"].includes(source)) {
    return Response.json({ error: "Unknown campaign source." }, { status: 400 });
  }

  const sanitized = recipientsInput
    .map(sanitizeRecipient)
    .filter((recipient): recipient is Recipient => Boolean(recipient));

  const recipients = Array.from(
    new Map(sanitized.map((recipient) => [recipient.email, recipient])).values(),
  );

  if (recipients.length === 0) {
    return Response.json(
      { error: "Add at least one recipient with a valid email." },
      { status: 400 },
    );
  }

  const { used, state } = await readQuota();

  if (state.remaining <= 0) {
    return Response.json(
      {
        error:
          "You have used all 100 free sends for today. Your quota resets at midnight UTC.",
        quota: state,
      },
      { status: 429 },
    );
  }

  if (recipients.length > state.remaining) {
    return Response.json(
      {
        error: `This campaign needs ${recipients.length} sends, but only ${state.remaining} remain today. Trim the list or upgrade to a higher limit.`,
        quota: state,
      },
      { status: 429 },
    );
  }

  if (recipients.length > state.limit) {
    return Response.json(
      { error: "Campaigns are capped at 100 recipients per day on the free plan." },
      { status: 429 },
    );
  }

  const payload = {
    sender: { name: senderName, email: senderEmail },
    campaign: { subject, body: bodyText },
    recipients,
    source,
    meta: {
      app: "Mailsy",
      version: "0.1.0",
      sentAt: new Date().toISOString(),
      count: recipients.length,
      idempotencyKey: crypto.randomUUID(),
    },
  };

  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    // No webhook configured: keep the product demoable without pretending a
    // real email was delivered.
    await new Promise((resolve) => setTimeout(resolve, 700));
    const nextUsed = used + recipients.length;
    await writeQuota(nextUsed);

    return Response.json(
      {
        ok: true,
        mode: "simulated",
        accepted: recipients.length,
        remaining: Math.max(0, state.limit - nextUsed),
        message:
          "Demo mode: the payload was validated and counted, but no webhook is configured. Add N8N_WEBHOOK_URL to send for real.",
        preview: {
          subject,
          recipients: recipients.slice(0, 3),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const webhookResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.N8N_WEBHOOK_SECRET
          ? { "x-mailsy-secret": process.env.N8N_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });

    const responseText = await webhookResponse.text();

    if (!webhookResponse.ok) {
      return Response.json(
        {
          error: `n8n returned ${webhookResponse.status}. Check that the workflow is active and the webhook path is correct.`,
          detail: responseText.slice(0, 500),
        },
        { status: 502 },
      );
    }

    const nextUsed = used + recipients.length;
    await writeQuota(nextUsed);

    return Response.json(
      {
        ok: true,
        mode: "live",
        accepted: recipients.length,
        remaining: Math.max(0, state.limit - nextUsed),
        message: `Handed ${recipients.length} ${recipients.length === 1 ? "email" : "emails"} to your n8n workflow.`,
        webhookStatus: webhookResponse.status,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "n8n took too long to respond. The campaign was not counted."
        : "Could not reach n8n. Check the webhook URL and that the workflow is active.";

    return Response.json({ error: message }, { status: 502 });
  }
}
