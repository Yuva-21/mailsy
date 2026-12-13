"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { cn } from "@/lib/utils";

gsap.registerPlugin(SplitText);

export function SplitHoverLabel({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const primaryRef = useRef<HTMLSpanElement>(null);
  const cloneRef = useRef<HTMLSpanElement>(null);
  const splitPrimaryRef = useRef<SplitText | null>(null);
  const splitCloneRef = useRef<SplitText | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const primary = primaryRef.current;
    const clone = cloneRef.current;
    if (!root || !primary || !clone) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const splitPrimary = SplitText.create(primary, {
      type: "chars,words",
      aria: "none",
    });
    const splitClone = SplitText.create(clone, {
      type: "chars,words",
      aria: "none",
    });

    splitPrimaryRef.current = splitPrimary;
    splitCloneRef.current = splitClone;

    gsap.set(splitClone.chars, {
      yPercent: 110,
      rotateX: -72,
      opacity: 0,
      transformOrigin: "50% 100%",
    });

    const triggerTarget = root.closest("a, button") ?? root;

    const onEnter = () => {
      gsap.killTweensOf(splitPrimary.chars);
      gsap.killTweensOf(splitClone.chars);

      gsap.to(splitPrimary.chars, {
        yPercent: -110,
        rotateX: 72,
        opacity: 0,
        duration: 0.34,
        stagger: 0.016,
        ease: "power3.out",
      });
      gsap.to(splitClone.chars, {
        yPercent: 0,
        rotateX: 0,
        opacity: 1,
        duration: 0.36,
        stagger: 0.016,
        ease: "power3.out",
      });
    };

    const onLeave = () => {
      gsap.killTweensOf(splitPrimary.chars);
      gsap.killTweensOf(splitClone.chars);

      gsap.to(splitPrimary.chars, {
        yPercent: 0,
        rotateX: 0,
        opacity: 1,
        duration: 0.32,
        stagger: 0.012,
        ease: "power3.out",
      });
      gsap.to(splitClone.chars, {
        yPercent: 110,
        rotateX: -72,
        opacity: 0,
        duration: 0.28,
        stagger: 0.012,
        ease: "power2.in",
      });
    };

    triggerTarget.addEventListener("pointerenter", onEnter);
    triggerTarget.addEventListener("pointerleave", onLeave);

    return () => {
      triggerTarget.removeEventListener("pointerenter", onEnter);
      triggerTarget.removeEventListener("pointerleave", onLeave);
      splitPrimary.revert();
      splitClone.revert();
      splitPrimaryRef.current = null;
      splitCloneRef.current = null;
    };
  }, [text]);

  return (
    <span
      ref={rootRef}
      className={cn(
        "relative inline-grid overflow-hidden align-middle [perspective:500px]",
        className,
      )}
    >
      <span ref={primaryRef} className="inline-block">
        {text}
      </span>
      <span
        ref={cloneRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 inline-block"
      >
        {text}
      </span>
    </span>
  );
}

export function SplitLink({
  children,
  className,
  ...props
}: ComponentProps<typeof Link> & { children: string }) {
  return (
    <Link {...props} className={cn("inline-flex items-center", className)}>
      <SplitHoverLabel text={children} />
    </Link>
  );
}
