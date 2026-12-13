import Link from "next/link";
import { ArrowLeft, MailQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <section className="section-pad">
      <div className="shell flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full border border-[#1d1b16] bg-[#d9f36b] text-[#1d1b16] shadow-[0_5px_0_rgba(29,27,22,0.14)]">
          <MailQuestion className="size-7" />
        </span>
        <h1 className="mt-6 max-w-2xl text-[#1d1b16]">
          This page bounced.
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#6f6a5f]">
          The link might be old, or the campaign got the better of it. Head back
          to the studio and start a fresh send.
        </p>
        <Link href="/compose" className="btn-primary mt-7">
          <ArrowLeft className="size-4" /> Back to the composer
        </Link>
      </div>
    </section>
  );
}
