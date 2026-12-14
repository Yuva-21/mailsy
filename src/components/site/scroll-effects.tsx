"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

export function ScrollEffects() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            lenis.resize();
            ScrollTrigger.refresh();
          })
        : null;
    resizeObserver?.observe(document.body);

    const onSync = () => {
      lenis.resize();
      lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      ScrollTrigger.refresh();
    };
    window.addEventListener("mailsy:lenis-sync", onSync);

    return () => {
      window.removeEventListener("mailsy:lenis-sync", onSync);
      resizeObserver?.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const syncTimer = setTimeout(() => {
      lenisRef.current?.start();
      lenisRef.current?.resize();
    }, 500);

    gsap.registerPlugin(ScrollTrigger, SplitText);
    let context: gsap.Context | undefined;
    const splits: SplitText[] = [];

    const build = () => {
      splits.forEach((split) => split.revert());
      splits.length = 0;
      context?.revert();

      context = gsap.context(() => {
        const elements = gsap.utils.toArray<HTMLElement>("[data-reveal]");

        elements.forEach((element) => {
          const delay = Number(element.dataset.delay ?? 0);
          const distance = Number(element.dataset.distance ?? 30);

          gsap.fromTo(
            element,
            { y: distance, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              delay,
              ease: "power3.out",
              scrollTrigger: {
                trigger: element,
                start: "top 90%",
                once: true,
              },
            },
          );
        });

        const splitTargets = gsap.utils.toArray<HTMLElement>("[data-split-reveal]");
        splitTargets.forEach((target) => {
          const split = SplitText.create(target, {
            type: "words,chars",
            mask: "chars",
            smartWrap: true,
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.chars, {
                yPercent: 115,
                rotateX: -72,
                opacity: 0,
                transformOrigin: "50% 100%",
                duration: 0.72,
                stagger: 0.016,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: target,
                  start: "top 88%",
                  once: true,
                },
              });
            },
          });
          splits.push(split);
        });

        lenisRef.current?.resize();
        ScrollTrigger.refresh();
      });
    };

    // Wait until the page subtree has hydrated AND any route transition curtain
    // has finished before running GSAP reveal animations.
    let rafId = 0;
    let built = false;
    const startedAt = performance.now();

    const tryBuild = () => {
      if (built) return;
      const marked = window as Window & {
        __mailsyPageReady?: string;
        __mailsyTransitionActive?: boolean;
      };
      if (
        marked.__mailsyPageReady === pathname &&
        !marked.__mailsyTransitionActive
      ) {
        built = true;
        build();
        return;
      }
      if (performance.now() - startedAt < 8000) {
        rafId = requestAnimationFrame(tryBuild);
      }
    };

    const onTransitionComplete = () => {
      rafId = requestAnimationFrame(tryBuild);
    };
    window.addEventListener("mailsy:transition-complete", onTransitionComplete);
    rafId = requestAnimationFrame(tryBuild);

    const onResize = () => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(syncTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener(
        "mailsy:transition-complete",
        onTransitionComplete,
      );
      window.removeEventListener("resize", onResize);
      splits.forEach((split) => split.revert());
      context?.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [pathname]);

  return null;
}
