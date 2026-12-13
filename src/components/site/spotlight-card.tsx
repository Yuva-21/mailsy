"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";

type SpotlightCardProps = React.ComponentProps<"article"> & {
  as?: "article" | "div";
};

const updateSpotCoords = (event: React.PointerEvent<HTMLElement>) => {
  const card = event.currentTarget as HTMLElement;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  card.dataset.spotActive = "true";
};

/**
 * A card surface whose radial highlight follows the pointer.
 * Keeps the last cursor coordinates on leave and hides immediately
 * so the glow never snaps back to center.
 * When used with `.scoop-card`, renders the 3/4-round inverted pocket surface.
 */
export function SpotlightCard({
  as = "article",
  className,
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...props
}: SpotlightCardProps) {
  const Component = as as React.ElementType;
  const isScoop = Boolean(className?.includes("scoop-card"));

  return (
    <Component
      {...props}
      className={cn("spotlight-card", className)}
      onPointerEnter={(event: React.PointerEvent<HTMLElement>) => {
        updateSpotCoords(event);
        onPointerEnter?.(event);
      }}
      onPointerMove={(event: React.PointerEvent<HTMLElement>) => {
        updateSpotCoords(event);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLElement>) => {
        delete (event.currentTarget as HTMLElement).dataset.spotActive;
        onPointerLeave?.(event);
      }}
    >
      {isScoop ? (
        <span className="scoop-surface" aria-hidden="true">
          <svg
            viewBox="0 0 88 88"
            fill="none"
            className="pointer-events-none absolute right-0 top-0 h-[88px] w-[88px]"
          >
            <path
              d="M 50 0.5 A 6 6 0 0 1 50 12.5 A 25.5 25.5 0 1 0 75.5 38 A 6 6 0 0 1 87.5 38"
              stroke="var(--border)"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          </svg>
        </span>
      ) : null}
      {children}
    </Component>
  );
}
