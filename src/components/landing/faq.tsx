import { Minus, Plus } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";

const faqs = [
  {
    question: "Is Mailsy a sending service?",
    answer:
      "Not in this version. Mailsy is the composer and quota layer in front of your n8n workflow. n8n remains responsible for the actual Gmail send, so your existing credentials, prompts, attachments, and tracking stay in your control.",
  },
  {
    question: "How does the 100 emails per day limit work?",
    answer:
      "The API route keeps a browser-scoped daily counter and rejects a campaign that would take you over 100 sends. The composer shows the remaining quota before you press send. In the SaaS version this becomes an account-level limit backed by authentication and a database.",
  },
  {
    question: "Can I import an Excel or CSV file?",
    answer:
      "Yes. Drop an .xlsx or .csv file into the audience step. Mailsy parses it in the browser, maps common headers such as name, email, company, title, and research area, and shows the result before anything is sent.",
  },
  {
    question: "Do Google Sheets need to be public?",
    answer:
      "For the minor version, paste a public Google Sheet link and Mailsy will fetch the CSV export through a server route. Private sheets can still be handled inside n8n with your Google Drive or Sheets credentials.",
  },
  {
    question: "What exactly gets sent to n8n?",
    answer:
      "A typed JSON payload with the sender, campaign subject and body, and a list of recipients. Your webhook can loop over recipients, personalise merge tags, attach files, or hand the campaign to Gemini exactly like your current workflow.",
  },
  {
    question: "Is the payment page real?",
    answer:
      "The pricing and checkout screens are intentionally front-end only. You can preview the flow, but no card is charged, no payment details are stored, and no plan is actually upgraded. That backend is deliberately out of scope for the minor build.",
  },
  {
    question: "Where is my data stored?",
    answer:
      "Campaign content lives in React state until you send it. The daily quota lives in a small HTTP-only cookie. Mailsy does not ship with a database in this version, so imported rows are processed in the browser and not persisted.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="section-pad">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="Good questions"
            title={
              <>
                The small print,{" "}
                <span className="relative inline-block">
                  <span className="absolute inset-x-0 bottom-1 h-3 rotate-1 rounded-full bg-[#ffe3d9]" />
                  <span className="relative">without the fine print.</span>
                </span>
              </>
            }
            description="Everything you might want to know before you connect your workflow."
          />

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <details
                key={faq.question}
                data-reveal
                data-delay={index * 0.03}
                className="group rounded-2xl border border-[#ddd5c6] bg-[#fffdf8]/82 px-5 py-4 transition-colors open:bg-[#fffdf8]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.9rem] font-bold text-[#2e2b24] [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-[#d9d0bf] bg-[#f7f3ea] text-[#6f6a5f] transition-transform group-open:rotate-180">
                    <Plus className="size-3 group-open:hidden" />
                    <Minus className="hidden size-3 group-open:block" />
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-[0.83rem] leading-relaxed text-[#777064]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
