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
    label: "Warm intro (English)",
    text: "Write a warm, concise outreach email introducing our workflow tool and asking for a quick 15-minute chat this week.",
  },
  {
    label: "Outreach (Hindi / Hinglish)",
    text: "Startup founders ko hamare naye email tool ke baare mein ek chhota aur friendly intro email likho aur 15-minute call ke liye poocho.",
  },
  {
    label: "Follow-up (English)",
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
      <DialogContent className="w-[calc(100%-2rem)] max-w-2xl gap-0 overflow-hidden rounded-[2rem] border border-[#ddd5c6] bg-[#fffdf8] p-0 shadow-[0_32px_90px_rgba(29,27,22,0.24)] sm:max-w-2xl">
        <DialogHeader className="border-b border-[#ece4d5] bg-[#faf6ed] px-7 py-6 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#ffd6ca] bg-[#fff0ea] px-3 py-1 text-[0.68rem] font-bold text-[#b8401f]">
            <Sparkles className="size-3.5" /> Gemini AI Writer
          </div>
          <DialogTitle className="mt-2.5 text-[1.45rem] font-extrabold tracking-[-0.03em] text-[#1d1b16]">
            Draft your email with AI
          </DialogTitle>
          <DialogDescription className="mt-1 text-[0.84rem] leading-relaxed text-[#6f685b]">
            Describe what you want to say in{" "}
            <span className="font-bold text-[#3f3a30]">English or Hindi</span>.
            Gemini will generate both the subject line and email body with your
            merge tags.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-5 p-7">
          <div>
            <Label
              htmlFor="ai-prompt"
              className="text-[0.76rem] font-bold text-[#3f3a30]"
            >
              Prompt (English or Hindi)
            </Label>
            <textarea
              id="ai-prompt"
              rows={5}
              data-lenis-prevent
              className="mt-2 min-h-[8.5rem] w-full resize-y rounded-2xl border border-[#d9d0bf] bg-[#fffdf8] p-4 text-[0.88rem] leading-relaxed text-[#1d1b16] placeholder:text-[#9a9386] transition-colors focus:border-[#ff5c35] focus:outline-none focus:ring-4 focus:ring-[#ff5c35]/14"
              placeholder="e.g. Write a warm intro to {{company}} about our tool, or write in Hindi/Hinglish..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[0.68rem] font-bold text-[#8b8375]">
                Try a template:
              </span>
              {samplePrompts.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPrompt(sample.text)}
                  className="rounded-full border border-[#ddd5c6] bg-[#faf6ed] px-3 py-1 text-[0.68rem] font-semibold text-[#5c564a] transition-colors hover:border-[#ff5c35] hover:bg-[#fff0ea] hover:text-[#b8401f]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label
                htmlFor="ai-language"
                className="text-[0.76rem] font-bold text-[#3f3a30]"
              >
                Output language
              </Label>
              <select
                id="ai-language"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as "auto" | "english" | "hindi")
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d9d0bf] bg-[#fffdf8] px-3.5 text-[0.84rem] font-medium text-[#1d1b16] transition-colors focus:border-[#ff5c35] focus:outline-none focus:ring-4 focus:ring-[#ff5c35]/14"
              >
                <option value="auto">Auto (match prompt)</option>
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
              </select>
            </div>

            <div>
              <Label
                htmlFor="ai-tone"
                className="text-[0.76rem] font-bold text-[#3f3a30]"
              >
                Tone
              </Label>
              <select
                id="ai-tone"
                value={tone}
                onChange={(e) =>
                  setTone(e.target.value as "warm" | "professional" | "concise")
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d9d0bf] bg-[#fffdf8] px-3.5 text-[0.84rem] font-medium text-[#1d1b16] transition-colors focus:border-[#ff5c35] focus:outline-none focus:ring-4 focus:ring-[#ff5c35]/14"
              >
                <option value="warm">Warm &amp; personal</option>
                <option value="professional">Professional</option>
                <option value="concise">Short &amp; direct</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#efe8da] pt-5">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={generating}
              className="inline-flex h-11 items-center rounded-full border border-[#d9d0bf] bg-[#fffdf8] px-5 text-[0.8rem] font-bold text-[#4f4a40] transition-colors hover:border-[#1d1b16] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-6 text-[0.8rem] font-bold text-[#fffdf8] shadow-[0_3px_0_rgba(29,27,22,0.16)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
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
