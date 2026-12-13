"use client";

import { useState } from "react";
import { Loader2, Sparkles, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

type AiEmailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentSubject: string;
  currentBody: string;
  onGenerated: (result: { subject: string; body: string }) => void;
};

const samplePrompts = [
  {
    label: "Warm intro (EN)",
    text: "Write a warm, concise outreach email introducing our workflow tool and asking for a quick 15-minute chat this week.",
  },
  {
    label: "Hindi outreach (हिंदी)",
    text: "किसी स्टार्टअप फाउंडर को हमारे नए ईमेल टूल के बारे में एक छोटा और दोस्ताना परिचय ईमेल लिखें और 15 मिनट की कॉल के लिए पूछें।",
  },
  {
    label: "Follow-up (EN)",
    text: "Write a polite follow-up email referencing their work on {{researchArea}} at {{company}}.",
  },
];

export function AiEmailDialog({
  open,
  onOpenChange,
  currentSubject,
  currentBody,
  onGenerated,
}: AiEmailDialogProps) {
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState<"auto" | "english" | "hindi">("auto");
  const [tone, setTone] = useState<"warm" | "professional" | "concise">("warm");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!prompt.trim()) {
      toast.error("Enter a prompt in English or Hindi first.");
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/ai/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          language,
          tone,
          availableTags: ["firstName", "name", "company", "role", "researchArea"],
          currentSubject,
          currentBody,
        }),
      });

      const data = (await response.json()) as {
        subject?: string;
        body?: string;
        error?: string;
      };

      if (!response.ok || !data.subject || !data.body) {
        throw new Error(data.error ?? "Could not generate email.");
      }

      onGenerated({ subject: data.subject, body: data.body });
      toast.success("Email generated with Gemini.");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not generate email.",
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] p-0 shadow-[0_28px_80px_rgba(29,27,22,0.22)] sm:max-w-lg">
        <DialogHeader className="border-b border-[#ece4d5] bg-[#faf6ed] px-6 py-5 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#ffd6ca] bg-[#fff0ea] px-2.5 py-0.5 text-[0.66rem] font-bold text-[#b8401f]">
            <Sparkles className="size-3" /> Gemini AI Writer
          </div>
          <DialogTitle className="mt-2 text-[1.25rem] font-extrabold tracking-[-0.025em] text-[#1d1b16]">
            Draft your email with AI
          </DialogTitle>
          <DialogDescription className="text-[0.78rem] leading-relaxed text-[#6f685b]">
            Write a prompt in{" "}
            <span className="font-bold text-[#3f3a30]">English or Hindi</span>.
            Gemini will generate both the subject line and email body with your
            merge tags.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4 p-6">
          <div>
            <Label
              htmlFor="ai-prompt"
              className="text-[0.74rem] font-bold text-[#3f3a30]"
            >
              Prompt (English or हिंदी)
            </Label>
            <textarea
              id="ai-prompt"
              rows={4}
              data-lenis-prevent
              className="field mt-1.5 min-h-[7.5rem] resize-y rounded-2xl text-[0.86rem] leading-relaxed"
              placeholder="e.g. Write a warm intro to {{company}} about our tool… या हिंदी में लिखें: 'कंपनी के लिए एक छोटा परिचय ईमेल लिखें…'"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[0.64rem] font-bold text-[#8b8375]">
                Try:
              </span>
              {samplePrompts.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPrompt(sample.text)}
                  className="rounded-full border border-[#ddd5c6] bg-[#faf6ed] px-2.5 py-1 text-[0.66rem] font-semibold text-[#5c564a] transition-colors hover:border-[#ff5c35] hover:bg-[#fff0ea] hover:text-[#b8401f]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label
                htmlFor="ai-language"
                className="text-[0.74rem] font-bold text-[#3f3a30]"
              >
                Output language
              </Label>
              <select
                id="ai-language"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as "auto" | "english" | "hindi")
                }
                className="field mt-1.5 h-10 rounded-xl py-1.5 text-[0.82rem]"
              >
                <option value="auto">Auto (match prompt)</option>
                <option value="english">English</option>
                <option value="hindi">Hindi (हिंदी)</option>
              </select>
            </div>

            <div>
              <Label
                htmlFor="ai-tone"
                className="text-[0.74rem] font-bold text-[#3f3a30]"
              >
                Tone
              </Label>
              <select
                id="ai-tone"
                value={tone}
                onChange={(e) =>
                  setTone(e.target.value as "warm" | "professional" | "concise")
                }
                className="field mt-1.5 h-10 rounded-xl py-1.5 text-[0.82rem]"
              >
                <option value="warm">Warm &amp; personal</option>
                <option value="professional">Professional</option>
                <option value="concise">Short &amp; direct</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#efe8da] pt-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={generating}
              className="inline-flex h-10 items-center rounded-full border border-[#d9d0bf] bg-[#fffdf8] px-4 text-[0.78rem] font-bold text-[#4f4a40] transition-colors hover:border-[#1d1b16] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-5 text-[0.78rem] font-bold text-[#fffdf8] shadow-[0_3px_0_rgba(29,27,22,0.16)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <WandSparkles className="size-4 text-[#ff7a59]" />
              )}
              {generating ? "Generating…" : "Generate email"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
