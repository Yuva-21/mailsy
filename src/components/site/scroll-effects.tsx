"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

export function ScrollEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      touchMultiplier: 1.1,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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

        ScrollTrigger.refresh();
      });
    };

    // Wait until the page subtree has hydrated before touching its DOM, then
    // give the outgoing page transition time to finish.
    let rafId = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const startedAt = performance.now();

    const waitForPage = () => {
      const marked = window as Window & { __mailsyPageReady?: string };
      if (marked.__mailsyPageReady === pathname) {
        timeout = setTimeout(build, 480);
        return;
      }
      if (performance.now() - startedAt < 8000) {
        rafId = requestAnimationFrame(waitForPage);
      }
    };

    rafId = requestAnimationFrame(waitForPage);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      if (timeout) clearTimeout(timeout);
      window.removeEventListener("resize", onResize);
      splits.forEach((split) => split.revert());
      context?.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [pathname]);

  return null;
}
