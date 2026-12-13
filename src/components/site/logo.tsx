import Link from "next/link";
import { Mail } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid size-9 place-items-center rounded-[0.8rem] border border-[#1d1b16] bg-[#ff5c35] text-[#fffdf8] shadow-[0_3px_0_rgba(29,27,22,0.18)]">
        <Mail className="size-[18px]" strokeWidth={2.4} />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-[#1d1b16] bg-[#d9f36b]" />
      </span>
      {!compact ? (
        <span className="text-[1.22rem] font-extrabold tracking-[-0.05em] text-[#1d1b16]">
          mailsy
        </span>
      ) : null}
    </span>
  );
}

export function FooterLogo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Mailsy home">
      <Logo />
    </Link>
  );
}
