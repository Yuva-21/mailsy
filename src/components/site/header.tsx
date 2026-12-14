"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { SplitHoverLabel } from "@/components/site/split-link";
import { useAuthStatus } from "@/components/auth/auth-provider";

const links = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/#faq" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { status } = useAuthStatus();
  const initial =
    status.user?.name?.trim().charAt(0).toUpperCase() ||
    status.user?.email?.trim().charAt(0).toUpperCase() ||
    "G";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const close = () => setOpen(false);
    const id = setTimeout(close, 0);
    window.addEventListener("hashchange", close);
    return () => {
      clearTimeout(id);
      window.removeEventListener("hashchange", close);
    };
  }, [pathname]);

  return (
    <header data-site-chrome className="fixed inset-x-0 top-0 z-50 px-2 pt-2.5 sm:px-5 sm:pt-3">
      <div
        className={`mx-auto flex h-16 w-full max-w-[80rem] items-center justify-between rounded-full border px-3 pl-3.5 transition-all duration-300 sm:px-4 sm:pl-5 ${
          scrolled || open
            ? "border-white/70 bg-[#fbf8f0]/72 shadow-[0_14px_40px_rgba(29,27,22,0.12),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl backdrop-saturate-150"
            : "border-white/60 bg-[#fffdf8]/48 shadow-[0_8px_28px_rgba(29,27,22,0.06),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-xl backdrop-saturate-150"
        }`}
      >
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2.5 rounded-full"
          aria-label="Mailsy home"
        >
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => {
            const active =
              link.href === "/pricing" && pathname === "/pricing";
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-2 text-[0.84rem] font-semibold transition-colors ${
                  active
                    ? "bg-[#1d1b16] text-[#fffdf8]"
                    : "text-[#5d574b] hover:bg-[#efe8d9] hover:text-[#1d1b16]"
                }`}
              >
                <SplitHoverLabel text={link.label} />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {status.authenticated ? (
            <Link
              href="/login"
              title={status.user?.email}
              className="hidden items-center gap-1.5 rounded-full border border-[#d9d0bf] bg-[#fffdf8]/80 py-1 pl-1 pr-3 text-[0.68rem] font-bold text-[#4f4a40] transition-colors hover:border-[#1d1b16] sm:inline-flex"
            >
              <span className="grid size-6 place-items-center rounded-full bg-[#1d1b16] text-[0.62rem] font-extrabold text-[#fffdf8]">
                {initial}
              </span>
              <span className="max-w-[8rem] truncate">
                {status.user?.email}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full border border-[#d9d0bf] bg-[#fffdf8]/80 px-3.5 py-2 text-[0.8rem] font-bold text-[#3f3a30] transition-colors hover:border-[#1d1b16] hover:bg-[#efe8d9] hover:text-[#1d1b16] sm:inline-flex"
            >
              Sign in
            </Link>
          )}
          <span className="hidden items-center gap-1.5 rounded-full border border-[#d9d0bf] bg-[#fffdf8]/70 px-3 py-1.5 text-[0.68rem] font-bold text-[#5c564a] lg:inline-flex">
            <span className="size-1.5 rounded-full bg-[#ff5c35]" />
            100 free / day
          </span>
          <Link
            href="/compose"
            onClick={() => setOpen(false)}
            className="group inline-flex h-10 items-center gap-1.5 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-4 text-[0.84rem] font-bold text-[#fffdf8] shadow-[0_4px_0_rgba(29,27,22,0.16)] transition-transform hover:-translate-y-0.5"
          >
            <SplitHoverLabel text="Start sending" />
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="grid size-10 place-items-center rounded-full border border-[#d9d0bf] bg-[#fffdf8] text-[#1d1b16] md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="shell mt-2 overflow-hidden rounded-[2rem] border border-[#d9d0bf] bg-[#fffdf8] p-3 shadow-[0_24px_70px_rgba(54,45,29,0.16)] md:hidden"
          >
            <nav className="flex flex-col" aria-label="Mobile">
              {links.map((link, index) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * index }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-[0.95rem] font-semibold text-[#3f3a30] hover:bg-[#f3eee3]"
                  >
                    {link.label}
                    <ArrowUpRight className="size-4 text-[#8b8375]" />
                  </Link>
                </motion.div>
              ))}
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-[0.95rem] font-semibold text-[#3f3a30] hover:bg-[#f3eee3]"
              >
                {status.authenticated ? "Your account" : "Sign in"}
                <ArrowUpRight className="size-4 text-[#8b8375]" />
              </Link>
              <Link
                href="/compose"
                onClick={() => setOpen(false)}
                className="mt-2 flex h-12 items-center justify-center rounded-2xl bg-[#1d1b16] text-sm font-bold text-[#fffdf8]"
              >
                Open the composer
              </Link>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
