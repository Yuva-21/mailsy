"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Gauge,
  Info,
  Loader2,
  Mail,
  Plus,
  Send,
  Sheet,
  Sparkles,
  Trash2,
  Upload,
  Users,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Tabs,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UpgradeDialog } from "@/components/pricing/upgrade-dialog";
import { SendResultDialog } from "@/components/compose/send-result-dialog";
import { AiEmailDialog } from "@/components/compose/ai-email-dialog";
import { GoogleSheetPicker } from "@/components/compose/google-sheet-picker";
import {
  emptyRecipient,
  isValidEmail,
  renderTemplate,
  rowsToRecipients,
  sampleRecipients,
} from "@/lib/recipients";
import { plans, DAILY_LIMIT } from "@/lib/pricing";
import { trackLoadingTask } from "@/lib/loading-tasks";
import type {
  CampaignSource,
  QuotaState,
  Recipient,
  SendResult,
} from "@/lib/types";

const defaultBody = `Hi {{firstName}},

I came across your work on {{researchArea}} at {{company}} and wanted to reach out.

I am building a small tool that helps teams turn their existing lead sheets into warm, personal introductions — with the actual sending handled by n8n.

Would it be worth a short conversation this week?

Warmly,
Ada`;

type ImportInfo = {
  label: string;
  imported: number;
  skipped: number;
  source: CampaignSource;
};

type FieldErrors = Partial<
  Record<"senderName" | "senderEmail" | "subject" | "body" | "recipients" | "consent" | "quota", string>
>;

function StepCard({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-reveal
      className="overflow-hidden rounded-[1.75rem] border border-[#ddd5c6] bg-[#fffdf8] shadow-[0_16px_45px_rgba(54,45,29,0.06)]"
    >
      <header className="flex items-start gap-3 border-b border-[#ece4d5] bg-[#faf6ed] px-5 py-4">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-[#1d1b16] bg-[#1d1b16] text-[0.75rem] font-extrabold text-[#fffdf8]">
          {step}
        </span>
        <div>
          <h2 className="text-[1.05rem] font-extrabold tracking-[-0.025em] text-[#1d1b16]">
            {title}
          </h2>
          <p className="mt-0.5 text-[0.72rem] leading-relaxed text-[#8b8375]">
            {description}
          </p>
        </div>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      data-field-error="true"
      className="mt-1.5 flex items-center gap-1 text-[0.68rem] font-semibold text-[#b8401f]"
    >
      <CircleAlert className="size-3" /> {message}
    </p>
  );
}

export function ComposeStudio() {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("A quick idea for {{company}}");
  const [body, setBody] = useState(defaultBody);
  const [recipients, setRecipients] = useState<Recipient[]>([emptyRecipient()]);
  const [source, setSource] = useState<CampaignSource>("manual");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [quota, setQuota] = useState<QuotaState>({
    limit: DAILY_LIMIT,
    used: 0,
    remaining: DAILY_LIMIT,
    date: "",
    resetsAt: "",
  });
  const [demoMode, setDemoMode] = useState(true);
  const [serviceAccountEmail, setServiceAccountEmail] = useState<string | null>(
    null,
  );
  const [result, setResult] = useState<SendResult | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [importInfo, setImportInfo] = useState<ImportInfo | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refreshQuota = useCallback(async () => {
    try {
      const response = await fetch("/api/quota", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as QuotaState;
      setQuota(data);
    } catch {
      // Keep the last known quota; the API still enforces the real limit.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    trackLoadingTask(
      "compose-quota",
      fetch("/api/quota", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: QuotaState | null) => {
          if (!cancelled && data) setQuota(data);
        })
        .catch(() => {}),
    );

    trackLoadingTask(
      "compose-config",
      fetch("/api/config", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then(
          (data: {
            demoMode?: boolean;
            sheetServiceAccount?: string | null;
          } | null) => {
            if (cancelled || !data) return;
            setDemoMode(Boolean(data.demoMode));
            setServiceAccountEmail(data.sheetServiceAccount ?? null);
          },
        )
        .catch(() => {}),
    );

    fetch("/api/user/profile", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            profile?: { name?: string; email?: string } | null;
          } | null,
        ) => {
          if (cancelled || !data?.authenticated || !data.profile) return;
          const profile = data.profile;
          if (profile.name) {
            setSenderName((current) => current || profile.name || "");
          }
          if (profile.email) {
            setSenderEmail((current) => current || profile.email || "");
          }
        },
      )
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const validRecipients = useMemo(
    () => recipients.filter((recipient) => isValidEmail(recipient.email)),
    [recipients],
  );

  const uniqueRecipients = useMemo(() => {
    const seen = new Set<string>();
    return validRecipients.filter((recipient) => {
      const email = recipient.email.toLowerCase();
      if (seen.has(email)) return false;
      seen.add(email);
      return true;
    });
  }, [validRecipients]);

  const duplicateCount = validRecipients.length - uniqueRecipients.length;
  const invalidCount = recipients.filter(
    (recipient) => recipient.email.trim() && !isValidEmail(recipient.email),
  ).length;
  const sendCount = uniqueRecipients.length;
  const overQuota = sendCount > quota.remaining;
  const quotaExhausted = quota.remaining <= 0;
  const quotaPercent = Math.min(100, Math.round((quota.used / quota.limit) * 100));
  const previewRecipient = uniqueRecipients[0] ?? sampleRecipients()[0];

  const updateRecipient = (
    index: number,
    key: "name" | "email" | "company" | "role" | "researchArea",
    value: string,
  ) => {
    setRecipients((current) =>
      current.map((recipient, rowIndex) =>
        rowIndex === index ? { ...recipient, [key]: value } : recipient,
      ),
    );
    setErrors((current) => ({ ...current, recipients: undefined, quota: undefined }));
  };

  const addRecipient = () => {
    setSource("manual");
    setRecipients((current) => [...current, emptyRecipient()]);
  };

  const removeRecipient = (index: number) => {
    setRecipients((current) => {
      const next = current.filter((_, rowIndex) => rowIndex !== index);
      return next.length > 0 ? next : [emptyRecipient()];
    });
  };

  const dedupeRecipients = () => {
    setRecipients(uniqueRecipients.length ? uniqueRecipients : [emptyRecipient()]);
    toast.success("Duplicate emails removed.");
  };

  const loadSample = () => {
    setSource("manual");
    setRecipients(sampleRecipients());
    setSenderName((current) => current || "Ada Lovelace");
    setSenderEmail((current) => current || "ada@mailsy.studio");
    setImportInfo({
      label: "Sample researchers",
      imported: 3,
      skipped: 0,
      source: "manual",
    });
    setErrors({});
    toast.success("Sample list loaded.");
  };

  const applyParsedRows = (
    headers: string[],
    rows: unknown[][],
    label: string,
    nextSource: CampaignSource,
  ) => {
    const parsed = rowsToRecipients(headers, rows);

    if (parsed.recipients.length === 0) {
      throw new Error(
        "No valid email addresses found. Check that your sheet has an email column.",
      );
    }

    setRecipients(parsed.recipients.slice(0, 2_000));
    setSource(nextSource);
    setImportInfo({
      label,
      imported: parsed.recipients.length,
      skipped: parsed.skipped,
      source: nextSource,
    });
    setErrors((current) => ({ ...current, recipients: undefined, quota: undefined }));
    toast.success(
      `Imported ${parsed.recipients.length} ${
        parsed.recipients.length === 1 ? "recipient" : "recipients"
      } from ${label}.`,
    );
  };

  const parseCsv = (csv: string, label: string, nextSource: CampaignSource) => {
    const parsed = Papa.parse<string[]>(csv, { skipEmptyLines: "greedy" });
    if (!parsed.data.length) {
      throw new Error("The sheet looked empty.");
    }
    const [headerRow, ...rows] = parsed.data;
    applyParsedRows(headerRow ?? [], rows, label, nextSource);
  };

  const handleFile = async (file: File) => {
    setParsing(true);
    const lower = file.name.toLowerCase();

    try {
      if (lower.endsWith(".csv")) {
        const text = await file.text();
        parseCsv(text, file.name, "upload");
      } else if (lower.endsWith(".xlsx")) {
        const rows = await readSheet(file);
        if (!rows.length) throw new Error("The workbook looked empty.");
        const [headerRow, ...dataRows] = rows;
        const headers = (headerRow ?? []).map((cell) =>
          cell === null || cell === undefined ? "" : String(cell),
        );
        applyParsedRows(headers, dataRows, file.name, "upload");
      } else {
        throw new Error("Use a .csv or .xlsx file.");
      }
      setErrors((current) => ({ ...current, recipients: undefined }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not read that file.";
      toast.error(message);
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const insertTag = (tag: string) => {
    const token = `{{${tag}}}`;
    const element = bodyRef.current;
    if (!element) {
      setBody((current) => `${current}${token}`);
      return;
    }
    const start = element.selectionStart ?? body.length;
    const end = element.selectionEnd ?? body.length;
    const next = `${body.slice(0, start)}${token}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (!senderName.trim()) next.senderName = "Add the name recipients should see.";
    if (!isValidEmail(senderEmail)) next.senderEmail = "Use a valid sender email.";
    if (!subject.trim()) next.subject = "Add a subject line.";
    if (!body.trim()) next.body = "Write a short message first.";
    if (uniqueRecipients.length === 0) {
      next.recipients = "Add or import at least one valid recipient.";
    }
    if (quotaExhausted) {
      next.quota = "Your 100 sends for today are used up. Try again after reset.";
    } else if (overQuota) {
      next.quota = `You have ${quota.remaining} sends left today, but this list has ${sendCount}.`;
    }
    if (!consent) {
      next.consent = "Confirm that these recipients are happy to hear from you.";
    }

    return next;
  };

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const messages = Object.values(nextErrors).filter(Boolean);
      toast.error(
        messages.length === 1
          ? messages[0]
          : `Please fix ${messages.length} items: ${messages[0]}`,
      );
      requestAnimationFrame(() => {
        const target =
          document.querySelector<HTMLElement>('[aria-invalid="true"]') ??
          document.querySelector<HTMLElement>('[data-field-error="true"]');
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        target?.focus?.({ preventScroll: true });
      });
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { name: senderName.trim(), email: senderEmail.trim() },
          campaign: { subject: subject.trim(), body: body.trim() },
          recipients: uniqueRecipients,
          source,
        }),
      });
      const data = (await response.json()) as SendResult & {
        error?: string;
        quota?: QuotaState;
      };

      if (!response.ok) {
        if (data.quota) setQuota(data.quota);
        toast.error(data.error ?? "The campaign could not be handed to n8n.");
        return;
      }

      setResult(data);
      setResultOpen(true);
      setConsent(false);
      await refreshQuota();
      toast.success(
        data.mode === "live"
          ? "Campaign handed to n8n."
          : "Demo send complete — no email was actually sent.",
      );
    } catch {
      toast.error("Network error. The campaign was not counted.");
    } finally {
      setSending(false);
    }
  };

  const resetCampaign = () => {
    setSenderName("");
    setSenderEmail("");
    setSubject("A quick idea for {{company}}");
    setBody(defaultBody);
    setRecipients([emptyRecipient()]);
    setSource("manual");
    setConsent(false);
    setImportInfo(null);
    setErrors({});
    setResult(null);
  };

  return (
    <>
      <section className="relative overflow-hidden pb-16 pt-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] line-grid opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="shell relative">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold text-[#7c7466] transition-colors hover:text-[#1d1b16]"
          >
            <ArrowLeft className="size-3.5" /> Back to Mailsy
          </Link>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="tag">
                <WandSparkles className="size-3.5 text-[#ff5c35]" />
                Campaign studio
              </span>
              <h1 className="mt-4 max-w-3xl text-[#1d1b16]">
                A thoughtful send,{" "}
                <span className="relative inline-block">
                  <span className="absolute inset-x-0 bottom-1 h-4 -rotate-1 rounded-full bg-[#d9f36b]" />
                  <span className="relative">without the busywork.</span>
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-[0.95rem] leading-[1.75] text-[#6f6a5f]">
                Import your list, add your note once, and hand the whole campaign
                to your n8n workflow. The free plan allows 100 sends per day.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-[#ddd5c6] bg-[#fffdf8]/85 px-4 py-3 shadow-sm">
              <div className="relative grid size-12 place-items-center rounded-full">
                <div
                  className="quota-ring absolute inset-0 rounded-full"
                  style={{ "--value": quotaPercent } as React.CSSProperties}
                />
                <div className="relative grid size-9 place-items-center rounded-full bg-[#fffdf8] text-[0.7rem] font-extrabold text-[#1d1b16]">
                  {quota.remaining}
                </div>
              </div>
              <div>
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#9a9284]">
                  Free sends left today
                </p>
                <p className="mt-0.5 text-[0.78rem] font-extrabold text-[#1d1b16]">
                  {quota.used} of {quota.limit} used
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] xl:gap-6">
            <form
              id="campaign-form"
              className="min-w-0 space-y-5"
              onSubmit={handleSend}
              noValidate
            >
              <StepCard
                step={1}
                title="Who is it from?"
                description="This is the identity your recipients will see in the preview."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="sender-name" className="text-[0.72rem] font-bold text-[#4f4a40]">
                      Sender name
                    </Label>
                    <Input
                      id="sender-name"
                      className="field mt-1.5"
                      placeholder="Ada Lovelace"
                      value={senderName}
                      onChange={(event) => {
                        setSenderName(event.target.value);
                        setErrors((current) => ({ ...current, senderName: undefined }));
                      }}
                      aria-invalid={Boolean(errors.senderName)}
                      autoComplete="name"
                    />
                    <FieldError message={errors.senderName} />
                  </div>
                  <div>
                    <Label htmlFor="sender-email" className="text-[0.72rem] font-bold text-[#4f4a40]">
                      Sender email
                    </Label>
                    <Input
                      id="sender-email"
                      type="email"
                      className="field mt-1.5"
                      placeholder="ada@yourstudio.com"
                      value={senderEmail}
                      onChange={(event) => {
                        setSenderEmail(event.target.value);
                        setErrors((current) => ({ ...current, senderEmail: undefined }));
                      }}
                      aria-invalid={Boolean(errors.senderEmail)}
                      autoComplete="email"
                    />
                    <FieldError message={errors.senderEmail} />
                  </div>
                </div>
                <p className="mt-2.5 text-[0.66rem] text-[#81796b]">
                  Used as your display name and <span className="font-semibold text-[#4f4a40]">Reply-To</span> address. The sending Gmail account is controlled by your n8n Gmail credential.
                </p>
              </StepCard>

              <StepCard
                step={2}
                title="Who are you writing to?"
                description="Manual rows, a spreadsheet, or a public Google Sheet. Duplicates are removed at send time."
              >
                <Tabs
                  value={source}
                  onValueChange={(value) => setSource(value as CampaignSource)}
                >
                  <TabsList className="relative grid h-auto w-full grid-cols-3 items-center overflow-hidden rounded-full border border-[#e3dbcc] bg-[#f3eee3] p-1">
                    <TabsIndicator />
                    <TabsTrigger
                      value="manual"
                      className="relative z-10 h-9 w-full min-w-0 gap-1.5 rounded-full border-0 bg-transparent px-2 text-[0.72rem] font-bold text-[#6d6659] data-active:bg-transparent data-active:text-[#1d1b16] data-active:shadow-none sm:px-3"
                    >
                      <Users className="size-3.5 shrink-0" />
                      <span className="truncate">Manual</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="upload"
                      className="relative z-10 h-9 w-full min-w-0 gap-1.5 rounded-full border-0 bg-transparent px-2 text-[0.72rem] font-bold text-[#6d6659] data-active:bg-transparent data-active:text-[#1d1b16] data-active:shadow-none sm:px-3"
                    >
                      <Upload className="size-3.5 shrink-0" />
                      <span className="truncate">CSV / Excel</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="google-sheet"
                      className="relative z-10 h-9 w-full min-w-0 gap-1.5 rounded-full border-0 bg-transparent px-2 text-[0.72rem] font-bold text-[#6d6659] data-active:bg-transparent data-active:text-[#1d1b16] data-active:shadow-none sm:px-3"
                    >
                      <Sheet className="size-3.5 shrink-0" />
                      <span className="truncate">Google Sheet</span>
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="mt-4">
                  {source === "manual" ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8e0d1] bg-[#faf6ed] px-3.5 py-3">
                      <p className="text-[0.72rem] leading-relaxed text-[#777064]">
                        Add rows below, or load a sample list to try the flow.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={loadSample}
                          className="h-8 rounded-full border-[#d4cbbb] bg-[#fffdf8] text-[0.68rem] font-bold"
                        >
                          <Sparkles className="size-3.5" /> Sample list
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={addRecipient}
                          className="h-8 rounded-full bg-[#1d1b16] text-[0.68rem] font-bold text-[#fffdf8]"
                        >
                          <Plus className="size-3.5" /> Add row
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {source === "upload" ? (
                    <div>
                      <input
                        ref={fileRef}
                        type="file"
                        accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void handleFile(file);
                        }}
                      />
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => fileRef.current?.click()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            fileRef.current?.click();
                          }
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(event) => {
                          event.preventDefault();
                          setDragging(false);
                          const file = event.dataTransfer.files?.[0];
                          if (file) void handleFile(file);
                        }}
                        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
                          dragging
                            ? "border-[#ff5c35] bg-[#fff1eb]"
                            : "border-[#d8cfbf] bg-[#faf6ed] hover:border-[#b9ad99] hover:bg-[#f7f2e7]"
                        }`}
                      >
                        <span className="grid size-12 place-items-center rounded-full border border-[#1d1b16] bg-[#d9f36b] text-[#1d1b16] shadow-[0_4px_0_rgba(29,27,22,0.12)] transition-transform group-hover:-translate-y-0.5">
                          {parsing ? (
                            <Loader2 className="size-5 animate-spin" />
                          ) : (
                            <CloudUpload className="size-5" />
                          )}
                        </span>
                        <p className="mt-3 text-[0.84rem] font-extrabold text-[#2e2b24]">
                          {parsing ? "Reading your file…" : "Drop a CSV or Excel file"}
                        </p>
                        <p className="mt-1 text-[0.7rem] text-[#8b8375]">
                          or click to browse · max 2,000 rows · 5 MB
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="inline-flex items-center gap-1.5 text-[0.66rem] font-semibold text-[#8b8375]">
                          <Info className="size-3.5" />
                          Headers like email, name, company, role work best.
                        </p>
                        <a
                          href="/api/template"
                          className="inline-flex items-center gap-1.5 text-[0.66rem] font-bold text-[#1d1b16] underline decoration-[#ff5c35] underline-offset-4"
                        >
                          <Download className="size-3.5" /> Download template
                        </a>
                      </div>
                    </div>
                  ) : null}

                  {source === "google-sheet" ? (
                    <GoogleSheetPicker
                      serviceAccountEmail={serviceAccountEmail}
                      onImportCsv={(csv, label) => {
                        parseCsv(csv, label, "google-sheet");
                        setErrors((current) => ({
                          ...current,
                          recipients: undefined,
                        }));
                      }}
                    />
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6d5] px-2 py-1 text-[0.62rem] font-bold text-[#4c5b10]">
                      <Check className="size-3" strokeWidth={3} /> {sendCount} ready
                    </span>
                    {invalidCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fff0ea] px-2 py-1 text-[0.62rem] font-bold text-[#a64025]">
                        <AlertCircle className="size-3" /> {invalidCount} invalid
                      </span>
                    ) : null}
                    {duplicateCount > 0 ? (
                      <button
                        type="button"
                        onClick={dedupeRecipients}
                        className="inline-flex items-center gap-1 rounded-full bg-[#fff7d6] px-2 py-1 text-[0.62rem] font-bold text-[#7b5b06] underline underline-offset-2"
                      >
                        {duplicateCount} duplicate{duplicateCount === 1 ? "" : "s"} · remove
                      </button>
                    ) : null}
                    {importInfo ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#e4dccd] bg-[#fffdf8] px-2 py-1 text-[0.62rem] font-semibold text-[#81796b]">
                        <FileSpreadsheet className="size-3" />
                        {importInfo.label}
                        {importInfo.skipped > 0
                          ? ` · ${importInfo.skipped} skipped`
                          : ""}
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRecipients([emptyRecipient()]);
                      setImportInfo(null);
                    }}
                    className="text-[0.64rem] font-bold text-[#9a9284] underline underline-offset-2 hover:text-[#b8401f]"
                  >
                    Clear list
                  </button>
                </div>

                {errors.recipients ? (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#f1c7b9] bg-[#fff0ea] px-3 py-2.5 text-[0.7rem] font-semibold text-[#a64025]">
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {errors.recipients}
                  </div>
                ) : null}

                <div
                  data-lenis-prevent
                  className="mt-3 max-h-[23rem] overflow-auto rounded-xl border border-[#e3dbcc]"
                >
                  <Table className="min-w-[46rem]">
                    <TableHeader className="sticky top-0 z-10 bg-[#f7f3ea]">
                      <TableRow className="border-[#e3dbcc] hover:bg-transparent">
                        <TableHead className="w-9 px-3 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                          #
                        </TableHead>
                        <TableHead className="px-2 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                          Name
                        </TableHead>
                        <TableHead className="px-2 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                          Email
                        </TableHead>
                        <TableHead className="px-2 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                          Company
                        </TableHead>
                        <TableHead className="px-2 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#948c7d]">
                          Role
                        </TableHead>
                        <TableHead className="w-10 px-1" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recipients.map((recipient, index) => (
                        <TableRow
                          key={`recipient-${index}`}
                          className="border-[#f0e9dc] hover:bg-[#fdfaf3]"
                        >
                          <TableCell className="px-3 py-2 text-[0.66rem] font-bold text-[#b0a797]">
                            {index + 1}
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            <input
                              className="field-sm"
                              aria-label={`Recipient ${index + 1} name`}
                              placeholder="Maya Chen"
                              value={recipient.name}
                              onChange={(event) =>
                                updateRecipient(index, "name", event.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            <input
                              className={`field-sm ${
                                recipient.email.trim() && !isValidEmail(recipient.email)
                                  ? "border-[#c93d2b]"
                                  : ""
                              }`}
                              aria-label={`Recipient ${index + 1} email`}
                              placeholder="maya@university.edu"
                              value={recipient.email}
                              onChange={(event) =>
                                updateRecipient(index, "email", event.target.value)
                              }
                              type="email"
                            />
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            <input
                              className="field-sm"
                              aria-label={`Recipient ${index + 1} company`}
                              placeholder="Stanford"
                              value={recipient.company}
                              onChange={(event) =>
                                updateRecipient(index, "company", event.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell className="px-2 py-2">
                            <input
                              className="field-sm"
                              aria-label={`Recipient ${index + 1} role`}
                              placeholder="Researcher"
                              value={recipient.role}
                              onChange={(event) =>
                                updateRecipient(index, "role", event.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell className="px-1 py-2">
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => removeRecipient(index)}
                                    className="text-[#9a9284] hover:bg-[#fff0ea] hover:text-[#b8401f]"
                                    aria-label={`Remove recipient ${index + 1}`}
                                  />
                                }
                              >
                                <Trash2 className="size-3.5" />
                              </TooltipTrigger>
                              <TooltipContent>Remove row</TooltipContent>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="mt-2 text-[0.62rem] leading-relaxed text-[#9a9284]">
                  {recipients.length > 500
                    ? "Large list? Send in batches of 100 or trim to today's quota."
                    : "Rows without a valid email are skipped. Your data stays in this browser until you send."}
                </p>
              </StepCard>

              <StepCard
                step={3}
                title="What should it say?"
                description="Write once. Use merge tags to make each version feel one-to-one."
              >
                <div>
                  <Label htmlFor="campaign-subject" className="text-[0.72rem] font-bold text-[#4f4a40]">
                    Subject line
                  </Label>
                  <Input
                    id="campaign-subject"
                    className="field mt-1.5"
                    placeholder="A quick idea for {{company}}"
                    value={subject}
                    onChange={(event) => {
                      setSubject(event.target.value);
                      setErrors((current) => ({ ...current, subject: undefined }));
                    }}
                    aria-invalid={Boolean(errors.subject)}
                  />
                  <FieldError message={errors.subject} />
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="campaign-body" className="text-[0.72rem] font-bold text-[#4f4a40]">
                      Email body
                    </Label>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAiDialogOpen(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-3.5 text-[0.7rem] font-bold text-[#fffdf8] shadow-[0_2px_0_rgba(29,27,22,0.18)] transition-transform hover:-translate-y-0.5"
                      >
                        <Sparkles className="size-3.5 text-[#ff7a59]" />
                        Write with AI
                      </button>
                      <span className="text-[0.62rem] font-semibold text-[#9a9284]">
                        {body.length} characters · plain text
                      </span>
                    </div>
                  </div>
                  <textarea
                    id="campaign-body"
                    ref={bodyRef}
                    data-lenis-prevent
                    rows={9}
                    className="field mt-1.5 min-h-[13rem] resize-y leading-relaxed"
                    placeholder="Hi {{firstName}}, …"
                    value={body}
                    onChange={(event) => {
                      setBody(event.target.value);
                      setErrors((current) => ({ ...current, body: undefined }));
                    }}
                    aria-invalid={Boolean(errors.body)}
                  />
                  <FieldError message={errors.body} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-[0.64rem] font-bold text-[#8b8375]">
                    <WandSparkles className="size-3.5" /> Insert
                  </span>
                  {["firstName", "name", "company", "role", "researchArea"].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => insertTag(tag)}
                      className="rounded-full border border-[#ddd5c6] bg-[#f7f3ea] px-2.5 py-1 font-mono text-[0.6rem] font-semibold text-[#6f6a5f] transition-colors hover:border-[#ff5c35] hover:bg-[#fff0ea] hover:text-[#b8401f]"
                    >
                      {`{{${tag}}}`}
                    </button>
                  ))}
                </div>
              </StepCard>

              <div className="rounded-[1.5rem] border border-[#ddd5c6] bg-[#fffdf8] p-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => {
                      setConsent(event.target.checked);
                      setErrors((current) => ({ ...current, consent: undefined }));
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-[#ff5c35]"
                  />
                  <span>
                    <span className="block text-[0.78rem] font-bold text-[#2e2b24]">
                      I have a reason to contact these people.
                    </span>
                    <span className="mt-0.5 block text-[0.7rem] leading-relaxed text-[#81796b]">
                      I confirm this list is permission-based or otherwise
                      appropriate, and I understand Mailsy will hand the campaign
                      to my n8n workflow.
                    </span>
                    <FieldError message={errors.consent} />
                  </span>
                </label>
              </div>
            </form>

            <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
              <div
                data-reveal
                className="overflow-hidden rounded-[1.75rem] border border-[#1d1b16] bg-[#fffdf8] shadow-[0_20px_55px_rgba(54,45,29,0.1)]"
              >
                <div className="flex items-center justify-between border-b border-[#ebe3d4] bg-[#faf6ed] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-lg border border-[#1d1b16] bg-[#ff5c35] text-white">
                      <Mail className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-[0.7rem] font-extrabold text-[#1d1b16]">
                        Live preview
                      </p>
                      <p className="text-[0.56rem] font-semibold text-[#9a9284]">
                        First valid recipient
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#cfe89a] bg-[#f0f9d4] px-2 py-1 text-[0.55rem] font-bold text-[#4e5c12]">
                    <span className="size-1.5 rounded-full bg-[#69a60b]" />
                    live
                  </span>
                </div>

                <div className="p-4">
                  <div className="rounded-xl border border-[#e9e1d3] bg-[#fbf8f1] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-full bg-[#ffe3d9] text-[0.55rem] font-extrabold text-[#8d3f26]">
                        {(senderName || "Ada").slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[0.65rem] font-bold text-[#2e2b24]">
                          {senderName || "Your name"}{" "}
                          <span className="font-normal text-[#9a9284]">
                            &lt;{senderEmail || "you@studio.com"}&gt;
                          </span>
                        </p>
                        <p className="truncate text-[0.56rem] font-semibold text-[#9a9284]">
                          to {previewRecipient.name || previewRecipient.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-[0.8rem] font-extrabold leading-snug text-[#2e2b24]">
                    {renderTemplate(subject || "Your subject line", previewRecipient)}
                  </p>
                  <div
                    data-lenis-prevent
                    className="mt-2 max-h-[17rem] overflow-auto whitespace-pre-wrap text-[0.72rem] leading-[1.7] text-[#5d574b]"
                  >
                    {renderTemplate(body || "Your message preview appears here.", previewRecipient)}
                  </div>

                  <div className="mt-4 border-t border-[#ece4d5] pt-3">
                    <p className="text-[0.56rem] font-bold uppercase tracking-[0.11em] text-[#9a9284]">
                      Personalised for
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        previewRecipient.name || "Recipient",
                        previewRecipient.company || "Company",
                      ].map((value) => (
                        <span
                          key={value}
                          className="rounded-full border border-[#e3dbcc] bg-[#f7f3ea] px-2 py-1 text-[0.58rem] font-semibold text-[#6f6a5f]"
                        >
                          {value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div
                data-reveal
                data-delay="0.08"
                className="rounded-[1.75rem] border border-[#ddd5c6] bg-[#fffdf8] p-4 shadow-[0_16px_45px_rgba(54,45,29,0.06)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-[#f1eddf] text-[#5e584c]">
                      <Gauge className="size-4" />
                    </span>
                    <div>
                      <p className="text-[0.68rem] font-extrabold text-[#1d1b16]">
                        Daily quota
                      </p>
                      <p className="text-[0.58rem] font-semibold text-[#9a9284]">
                        Resets at midnight UTC
                      </p>
                    </div>
                  </div>
                  <p className="text-[0.72rem] font-extrabold text-[#1d1b16]">
                    {quota.used} / {quota.limit}
                  </p>
                </div>

                <Progress
                  value={quotaPercent}
                  className="mt-3 w-full gap-0 [&_[data-slot=progress-indicator]]:bg-[#ff5c35] [&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-[#e9e2d3]"
                />

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#e9e1d3] bg-[#faf6ed] px-3 py-2.5">
                    <p className="text-[0.54rem] font-bold uppercase tracking-[0.1em] text-[#9a9284]">
                      In this campaign
                    </p>
                    <p className="mt-0.5 text-[0.95rem] font-extrabold text-[#1d1b16]">
                      {sendCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e9e1d3] bg-[#faf6ed] px-3 py-2.5">
                    <p className="text-[0.54rem] font-bold uppercase tracking-[0.1em] text-[#9a9284]">
                      Left after send
                    </p>
                    <p className="mt-0.5 text-[0.95rem] font-extrabold text-[#1d1b16]">
                      {Math.max(0, quota.remaining - sendCount)}
                    </p>
                  </div>
                </div>

                {overQuota || quotaExhausted ? (
                  <div className="mt-3 rounded-xl border border-[#f1c7b9] bg-[#fff0ea] px-3 py-2.5">
                    <p className="text-[0.68rem] font-bold text-[#a64025]">
                      {quotaExhausted
                        ? "You have used all 100 free sends today."
                        : `This list is ${sendCount - quota.remaining} over today's remaining quota.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setUpgradeOpen(true)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[0.66rem] font-bold text-[#8a3a22] underline decoration-[#ff5c35] underline-offset-2"
                    >
                      Preview a higher limit <ArrowRight className="size-3" />
                    </button>
                  </div>
                ) : null}

                {errors.quota ? (
                  <p className="mt-2 flex items-center gap-1 text-[0.65rem] font-semibold text-[#b8401f]">
                    <CircleAlert className="size-3" /> {errors.quota}
                  </p>
                ) : null}

                <div className="mt-3 rounded-xl border border-[#e9e1d3] bg-[#faf6ed] px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`size-2 rounded-full ${
                        demoMode ? "bg-[#e0a800]" : "bg-[#69a60b]"
                      }`}
                    />
                    <p className="text-[0.63rem] font-bold text-[#5c564a]">
                      {demoMode
                        ? "Demo mode — no webhook configured"
                        : "n8n webhook configured"}
                    </p>
                  </div>
                  <p className="mt-1 text-[0.58rem] leading-relaxed text-[#9a9284]">
                    {demoMode
                      ? "Campaigns are validated and counted, but no email is sent."
                      : "The API will POST this campaign to your N8N_WEBHOOK_URL."}
                  </p>
                </div>

                <button
                  type="submit"
                  form="campaign-form"
                  disabled={sending || sendCount === 0}
                  className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1d1b16] text-sm font-bold text-[#fffdf8] shadow-[0_4px_0_rgba(29,27,22,0.16)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Handing to n8n…
                    </>
                  ) : (
                    <>
                      <Send className="size-4" /> Send {sendCount} {sendCount === 1 ? "email" : "emails"}
                    </>
                  )}
                </button>

                <p className="mt-2.5 text-center text-[0.58rem] leading-relaxed text-[#9a9284]">
                  Powered by your n8n workflow. No Gmail credentials touch this
                  app.
                </p>

                <button
                  type="button"
                  onClick={() => setUpgradeOpen(true)}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 text-[0.64rem] font-bold text-[#7c7466] underline decoration-[#ff5c35] underline-offset-2"
                >
                  <BadgeCheck className="size-3.5" />
                  Need more than 100 a day? Preview plans
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-2xl border border-[#e3dbcc] bg-[#faf6ed] px-3.5 py-3">
                <Info className="mt-0.5 size-4 shrink-0 text-[#8b8375]" />
                <p className="text-[0.64rem] leading-relaxed text-[#81796b]">
                  The daily quota is enforced by the API route. In this minor
                  build it is tied to this browser via an HTTP-only cookie; auth
                  and account-level limits come with the SaaS version.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <SendResultDialog
        result={result}
        open={resultOpen}
        onOpenChange={setResultOpen}
        onReset={resetCampaign}
      />

      <UpgradeDialog
        plan={plans.find((plan) => plan.id === "pro") ?? plans[1]}
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
      />

      <AiEmailDialog
        open={aiDialogOpen}
        onOpenChange={setAiDialogOpen}
        currentSubject={subject}
        currentBody={body}
        onGenerated={({ subject: nextSubject, body: nextBody }) => {
          setSubject(nextSubject);
          setBody(nextBody);
          setErrors((current) => ({
            ...current,
            subject: undefined,
            body: undefined,
          }));
        }}
      />
    </>
  );
}
