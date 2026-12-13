import Link from "next/link";
import { ArrowUpRight, Code2, Contact, Mail } from "lucide-react";
import { SplitHoverLabel } from "@/components/site/split-link";

const footerLinks = [
  {
    title: "Product",
    links: [
      { label: "Composer", href: "/compose" },
      { label: "Pricing", href: "/pricing" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "n8n setup", href: "/#integrations" },
      { label: "CSV template", href: "/api/template" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer data-site-chrome className="px-3 pb-3 pt-10 sm:px-5 sm:pb-5">
      <div className="shell relative overflow-hidden rounded-[2.4rem] border border-[#d9d0bf] bg-[#fffdf8] text-[#1d1b16]">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#d9f36b]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#ffcf69]/25 blur-3xl" />
        <div className="relative grid gap-10 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[1.3fr_0.7fr] lg:gap-16">
          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-[0.8rem] border border-[#1d1b16] bg-[#ff5c35] text-[#fffdf8]">
                <Mail className="size-[18px]" strokeWidth={2.4} />
              </span>
              <span className="text-[1.22rem] font-extrabold tracking-[-0.05em]">
                mailsy
              </span>
            </Link>
            <p className="mt-5 max-w-md text-[1.55rem] font-extrabold leading-[1.18] tracking-[-0.03em] sm:text-[1.9rem]">
              Less copy-paste.
              <br />
              More conversations.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#6f6a5f]">
              Built for people who still believe outreach should feel personal.
              Powered by your own n8n workflows.
            </p>
            <Link
              href="/compose"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-[#1d1b16] bg-[#d9f36b] px-5 text-sm font-bold text-[#1d1b16] shadow-[0_4px_0_rgba(29,27,22,0.14)] transition-transform hover:-translate-y-0.5"
            >
              <SplitHoverLabel text="Start for free" /> <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="relative grid grid-cols-2 gap-8">
            {footerLinks.map((group) => (
              <div key={group.title}>
                <h4 className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#9a9284]">
                  {group.title}
                </h4>
                <ul className="mt-4 space-y-3">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex text-sm text-[#6b6458] transition-colors hover:text-[#1d1b16]"
                      >
                        <SplitHoverLabel text={link.label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-col gap-4 border-t border-[#eee6d7] px-6 py-5 text-xs text-[#8b8375] sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <p>© 2026 Mailsy. A minor-version n8n companion.</p>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#e3dbcc] bg-[#faf6ed] px-2.5 py-1 font-semibold">
              Light mode only
            </span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="grid size-8 place-items-center rounded-full border border-[#e3dbcc] bg-[#fffdf8] text-[#6f6a5f] transition-colors hover:border-[#1d1b16] hover:text-[#1d1b16]"
            >
              <Code2 className="size-3.5" />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="grid size-8 place-items-center rounded-full border border-[#e3dbcc] bg-[#fffdf8] text-[#6f6a5f] transition-colors hover:border-[#1d1b16] hover:text-[#1d1b16]"
            >
              <Contact className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
