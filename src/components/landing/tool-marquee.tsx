import {
  FileJson,
  FileSpreadsheet,
  FileText,
  Mail,
  Sheet,
  Sparkles,
  Workflow,
} from "lucide-react";

const tools = [
  { label: "Google Sheets", icon: Sheet, tint: "#d9f36b" },
  { label: "Gmail", icon: Mail, tint: "#ffe3d9" },
  { label: "n8n", icon: Workflow, tint: "#ffd6c7" },
  { label: "CSV", icon: FileText, tint: "#d9f2ff" },
  { label: "Excel", icon: FileSpreadsheet, tint: "#d9f4dd" },
  { label: "Webhooks", icon: FileJson, tint: "#e8dcff" },
  { label: "Gemini", icon: Sparkles, tint: "#fff0b8" },
];

export function ToolMarquee() {
  const row = [...tools, ...tools];

  return (
    <section className="border-y border-[#ddd5c6]/70 bg-[#fffdf8]/45 py-5">
      <div className="shell">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
          <p className="shrink-0 text-center text-[0.62rem] font-bold uppercase tracking-[0.16em] text-[#8b8375] sm:text-left">
            Plays nicely with
            <br className="hidden sm:block" /> your stack
          </p>
          <div className="marquee w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="marquee-track items-center gap-3">
              {row.map((tool, index) => {
                const Icon = tool.icon;
                return (
                  <div
                    key={`${tool.label}-${index}`}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-[#ddd5c6] bg-[#fffdf8] py-1.5 pl-1.5 pr-4"
                  >
                    <span
                      className="grid size-7 place-items-center rounded-full border border-[#1d1b16]/10"
                      style={{ backgroundColor: tool.tint }}
                    >
                      <Icon className="size-3.5 text-[#3e3a31]" />
                    </span>
                    <span className="text-[0.76rem] font-bold text-[#4e493f]">
                      {tool.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
