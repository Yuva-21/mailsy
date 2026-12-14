"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

const ReactViewTransition: React.ComponentType<{
  name?: string;
  children: React.ReactNode;
}> =
  (
    React as unknown as {
      ViewTransition?: React.ComponentType<{
        name?: string;
        children: React.ReactNode;
      }>;
    }
  ).ViewTransition ??
  function Fallback({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
  };

function getRouteLabel(href: string): string {
  const path = href.split("#")[0].split("?")[0] || "/";
  if (path === "/") return "Home";
  if (path.startsWith("/compose")) return "Composer";
  if (path.startsWith("/pricing")) return "Pricing";
  if (path.startsWith("/login")) return "Account";
  if (path.startsWith("/privacy")) return "Privacy";
  if (path.startsWith("/terms")) return "Terms";
  return "Mailsy";
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [routeLabel, setRouteLabel] = useState("Mailsy");

  const isFirstRender = useRef(true);
  const navigatingViaCurtain = useRef(false);
  const exitCompleteRef = useRef(false);
  const activeTimeline = useRef<gsap.core.Timeline | null>(null);

  const contentRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  const syncScrollToHashOrTop = () => {
    const hash = window.location.hash;
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      window.dispatchEvent(new CustomEvent("mailsy:lenis-sync"));
      return undefined;
    }

    const targetId = hash.slice(1);
    const startedAt = performance.now();
    let rafId = 0;

    const scrollToHash = () => {
      const element = document.getElementById(targetId);
      if (element) {
        const y = element.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        window.dispatchEvent(new CustomEvent("mailsy:lenis-sync"));
        return;
      }
      if (performance.now() - startedAt < 1200) {
        rafId = requestAnimationFrame(scrollToHash);
      }
    };

    rafId = requestAnimationFrame(scrollToHash);
    return () => cancelAnimationFrame(rafId);
  };

  // Intercept internal link clicks to play the EXIT curtain before navigating
  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel")?.includes("external")
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      // Same-page hash link: let browser / smooth scroll handle it
      if (url.pathname === pathname && url.search === window.location.search) {
        return;
      }

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (
        reducedMotion ||
        !curtainRef.current ||
        !accentRef.current ||
        !emblemRef.current
      ) {
        return;
      }

      event.preventDefault();

      const destHref = `${url.pathname}${url.search}${url.hash}`;
      setRouteLabel(getRouteLabel(destHref));

      const win = window as Window & { __mailsyTransitionActive?: boolean };
      win.__mailsyTransitionActive = true;
      navigatingViaCurtain.current = true;
      exitCompleteRef.current = false;

      activeTimeline.current?.kill();

      const tl = gsap.timeline();
      activeTimeline.current = tl;

      tl.set([curtainRef.current, accentRef.current], {
        yPercent: 100,
        visibility: "visible",
      })
        .set(emblemRef.current, { opacity: 0, y: 12, scale: 0.9 })
        .to(accentRef.current, {
          yPercent: 0,
          duration: 0.38,
          ease: "power3.inOut",
        })
        .to(
          curtainRef.current,
          {
            yPercent: 0,
            duration: 0.44,
            ease: "power3.inOut",
          },
          "-=0.28",
        )
        .to(
          emblemRef.current,
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.24,
            ease: "back.out(1.7)",
          },
          "-=0.14",
        )
        .call(() => {
          exitCompleteRef.current = true;
          router.push(destHref);
        });
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
    };
  }, [pathname, router]);

  // Play the ENTER reveal when pathname changes
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (isFirstRender.current) {
      isFirstRender.current = false;
      const cleanupHash = syncScrollToHashOrTop();
      if (!reducedMotion && contentRef.current) {
        gsap.fromTo(
          contentRef.current,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }
      return cleanupHash;
    }

    const cleanupHash = syncScrollToHashOrTop();

    if (
      reducedMotion ||
      !curtainRef.current ||
      !accentRef.current ||
      !emblemRef.current ||
      !contentRef.current
    ) {
      return cleanupHash;
    }

    const win = window as Window & { __mailsyTransitionActive?: boolean };
    win.__mailsyTransitionActive = true;

    activeTimeline.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        navigatingViaCurtain.current = false;
        exitCompleteRef.current = false;
        win.__mailsyTransitionActive = false;
        window.dispatchEvent(new CustomEvent("mailsy:transition-complete"));
      },
    });
    activeTimeline.current = tl;

    if (navigatingViaCurtain.current) {
      // Curtain is already covering the viewport from the exit click
      tl.set([curtainRef.current, accentRef.current], {
        yPercent: 0,
        visibility: "visible",
      })
        .set(emblemRef.current, { opacity: 1, y: 0, scale: 1 })
        .to(emblemRef.current, {
          opacity: 0,
          y: -10,
          scale: 1.05,
          duration: 0.24,
          delay: 0.28,
          ease: "power2.in",
        })
        .to(
          curtainRef.current,
          {
            yPercent: -100,
            duration: 0.5,
            ease: "power3.inOut",
          },
          "-=0.06",
        )
        .to(
          accentRef.current,
          {
            yPercent: -100,
            duration: 0.46,
            ease: "power3.inOut",
          },
          "-=0.38",
        )
        .fromTo(
          contentRef.current,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.54,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          "-=0.38",
        )
        .set([curtainRef.current, accentRef.current], {
          visibility: "hidden",
        });
    } else {
      // Browser back/forward or programmatic navigation
      setRouteLabel(getRouteLabel(pathname));
      tl.set([curtainRef.current, accentRef.current], {
        yPercent: 100,
        visibility: "visible",
      })
        .set(emblemRef.current, { opacity: 0, y: 12, scale: 0.9 })
        .to(accentRef.current, {
          yPercent: 0,
          duration: 0.34,
          ease: "power3.inOut",
        })
        .to(
          curtainRef.current,
          {
            yPercent: 0,
            duration: 0.4,
            ease: "power3.inOut",
          },
          "-=0.24",
        )
        .to(
          emblemRef.current,
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.22,
            ease: "back.out(1.7)",
          },
          "-=0.14",
        )
        .to(emblemRef.current, {
          opacity: 0,
          y: -10,
          scale: 1.05,
          duration: 0.22,
          delay: 0.22,
          ease: "power2.in",
        })
        .to(
          curtainRef.current,
          {
            yPercent: -100,
            duration: 0.46,
            ease: "power3.inOut",
          },
          "-=0.06",
        )
        .to(
          accentRef.current,
          {
            yPercent: -100,
            duration: 0.44,
            ease: "power3.inOut",
          },
          "-=0.36",
        )
        .fromTo(
          contentRef.current,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.52,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          "-=0.36",
        )
        .set([curtainRef.current, accentRef.current], {
          visibility: "hidden",
        });
    }

    return () => {
      win.__mailsyTransitionActive = false;
      tl.kill();
      cleanupHash?.();
    };
  }, [pathname]);

  return (
    <>
      {/* Brand GSAP transition curtain */}
      <div
        ref={accentRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] invisible bg-[#ff5c35]"
      />
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[91] invisible flex items-center justify-center border-t-4 border-[#1d1b16] bg-[#f7f3ea]"
      >
        <div
          ref={emblemRef}
          className="flex items-center gap-3 rounded-full border border-[#1d1b16] bg-[#fffdf8] px-5 py-2.5 shadow-[0_6px_0_rgba(29,27,22,0.14)]"
        >
          <span className="relative grid size-8 place-items-center rounded-[0.65rem] border border-[#1d1b16] bg-[#ff5c35] text-[#fffdf8]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-[#1d1b16] bg-[#d9f36b]" />
          </span>
          <span className="text-[1.15rem] font-extrabold tracking-[-0.04em] text-[#1d1b16]">
            mailsy
          </span>
          <span className="h-4 w-px bg-[#ddd5c6]" />
          <span className="text-[0.82rem] font-bold uppercase tracking-[0.12em] text-[#6f685b]">
            {routeLabel}
          </span>
        </div>
      </div>

      <ReactViewTransition name="mailsy-page">
        <div ref={contentRef}>{children}</div>
      </ReactViewTransition>
    </>
  );
}
