"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, LockOpen, Sparkles } from "lucide-react";
import { formatInr, plans, type Plan } from "@/lib/pricing";

export type GradientSplitPricingProps = {
  onSelectPlan?: (plan: Plan) => void;
  header?: React.ReactNode;
};

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * noise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return v;
}

vec3 oklchToLinearSrgb(vec3 lch) {
  float L = lch.x;
  float C = lch.y;
  float h = radians(lch.z);
  float a = C * cos(h);
  float b = C * sin(h);

  float l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  float m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  float s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  float l = l_ * l_ * l_;
  float m = m_ * m_ * m_;
  float s = s_ * s_ * s_;

  return clamp(vec3(
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ), 0.0, 1.0);
}

vec3 mixOklch(vec3 c1, vec3 c2, float t) {
  float h1 = c1.z;
  float h2 = c2.z;
  float dh = mod(h2 - h1 + 540.0, 360.0) - 180.0;
  vec3 lch = vec3(
    mix(c1.x, c2.x, t),
    mix(c1.y, c2.y, t),
    mod(h1 + dh * t + 360.0, 360.0)
  );
  return oklchToLinearSrgb(lch);
}

vec3 linearToSrgb(vec3 c) {
  vec3 lo = 12.92 * c;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main() {
  vec2 uv = vUv;
  float theta = mod(uTime, 6.2) / 6.2 * 6.28318530718;
  float loopX = cos(theta);
  float loopY = sin(theta);

  // Upward-fanned vertical aurora / god-ray pillars
  float fanX = (uv.x - 0.5) * mix(1.25, 0.72, uv.y) + 0.5;
  float drift = fbm(vec2(fanX * 3.1 + loopX * 0.32, uv.y * 1.4 + loopY * 0.28));

  float pillarA = exp(-pow((fanX - 0.24 + drift * 0.14) * 4.4, 2.0));
  float pillarB = exp(-pow((fanX - 0.54 - drift * 0.12) * 3.8, 2.0));
  float pillarC = exp(-pow((fanX - 0.80 + drift * 0.10) * 4.8, 2.0));
  float rays = clamp(pillarA * 0.85 + pillarB * 1.05 + pillarC * 0.8, 0.0, 1.3);

  float rise = smoothstep(0.02, 0.95, uv.y + drift * 0.22 - 0.08);
  float energy = clamp(rise * 0.72 + rays * (0.32 + 0.45 * uv.y), 0.0, 1.0);

  // Bright, warm OKLCH palette stops:
  // Warm coral-terracotta -> brand orange (#ff5c35) -> bright tangerine -> peach -> luminous cream (#f7f3ea)
  vec3 terracotta = vec3(0.50, 0.16, 31.0);
  vec3 brandOrange = vec3(0.68, 0.20, 35.0);
  vec3 brightOrange = vec3(0.78, 0.17, 46.0);
  vec3 peach = vec3(0.89, 0.10, 58.0);
  vec3 cream = vec3(0.97, 0.014, 84.0);

  vec3 colLinear;
  if (energy < 0.24) {
    colLinear = mixOklch(terracotta, brandOrange, energy / 0.24);
  } else if (energy < 0.50) {
    colLinear = mixOklch(brandOrange, brightOrange, (energy - 0.24) / 0.26);
  } else if (energy < 0.76) {
    colLinear = mixOklch(brightOrange, peach, (energy - 0.50) / 0.26);
  } else {
    colLinear = mixOklch(peach, cream, (energy - 0.76) / 0.24);
  }

  // Screen-blended linear-light glow
  float glowMask = pow(clamp(rays * uv.y, 0.0, 1.0), 1.3) * 0.38;
  vec3 glowColor = oklchToLinearSrgb(vec3(0.88, 0.14, 52.0));
  colLinear = 1.0 - (1.0 - colLinear) * (1.0 - glowColor * glowMask);

  // Bright, light-toned dual-layer film grain
  vec2 px = uv * uResolution;
  float fineGrain = (hash21(px + vec2(loopX * 17.0, loopY * 23.0)) - 0.32) * 0.022;
  float softNoise = (noise(px * 0.045 + vec2(loopX, loopY)) - 0.32) * 0.018;
  vec3 srgb = linearToSrgb(colLinear) + fineGrain + softNoise;

  gl_FragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
`;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function drawFallbackGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const grad = ctx.createLinearGradient(0, height, width * 0.2, 0);
  grad.addColorStop(0, "#c2410c");
  grad.addColorStop(0.3, "#ff5c35");
  grad.addColorStop(0.58, "#ff9b70");
  grad.addColorStop(0.82, "#ffd9c2");
  grad.addColorStop(1, "#f7f3ea");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

const CARD_THEMES = [
  {
    bg: "bg-[#f7f3ea] text-[#1d1b16] border-[#d8d0c1]",
    strip: "from-[#d8d0c1] via-[#ff9b7a] to-[#ff5c35]",
    badge: "bg-[#efe8d9] text-[#4f4a40] border-[#d8d0c1]",
    checkBg: "bg-[#e9f6be] text-[#3e4a06]",
    muted: "text-[#6f6a5f]",
    divider: "bg-[#e3dbcc]",
    cta: "bg-[#1d1b16] text-[#fffdf8] border-[#1d1b16] hover:bg-[#312d25]",
    badgeLabel: "Free forever",
  },
  {
    bg: "bg-[#141210] text-[#fffdf8] border-[#2e2924] shadow-[0_24px_60px_rgba(20,18,16,0.28)]",
    strip: "from-[#ff5c35] via-[#ff9f5a] to-[#d9f36b]",
    badge: "bg-[#d9f36b] text-[#141210] border-[#d9f36b]",
    checkBg: "bg-[#d9f36b]/20 text-[#d9f36b]",
    muted: "text-[#b8b0a2]",
    divider: "bg-[#2e2924]",
    cta: "bg-[#d9f36b] text-[#141210] border-[#d9f36b] hover:bg-[#e5f88d]",
    badgeLabel: "Most popular",
  },
  {
    bg: "bg-[#efe8d9] text-[#1d1b16] border-[#d5cbb8]",
    strip: "from-[#ff5c35] via-[#d9f36b] to-[#1d1b16]",
    badge: "bg-[#fffdf8] text-[#1d1b16] border-[#d5cbb8]",
    checkBg: "bg-[#1d1b16] text-[#fffdf8]",
    muted: "text-[#5c564a]",
    divider: "bg-[#ddd3c0]",
    cta: "bg-[#fffdf8] text-[#1d1b16] border-[#1d1b16] hover:bg-[#faf6ed]",
    badgeLabel: "High volume",
  },
] as const;

const FLIP_WINDOWS: ReadonlyArray<[number, number]> = [
  [0.56, 0.74],
  [0.62, 0.80],
  [0.68, 0.86],
];

export function GradientSplitPricing({
  onSelectPlan,
  header,
}: GradientSplitPricingProps) {
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const frontCanvasRefs = useRef<Array<HTMLCanvasElement | null>>([
    null,
    null,
    null,
  ]);
  const [progress, setProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [stageSize, setStageSize] = useState({
    width: 1100,
    height: 440,
    viewportH: 820,
  });

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const updateMobile = () => setIsMobile(mqMobile.matches);
    updateMobile();
    mqMobile.addEventListener("change", updateMobile);

    const updateSize = () => {
      const el = stageRef.current;
      if (el) {
        setStageSize({
          width: el.clientWidth || 1100,
          height: el.clientHeight || 440,
          viewportH: window.innerHeight || 820,
        });
      }
    };
    updateSize();

    const observer =
      typeof ResizeObserver !== "undefined" && stageRef.current
        ? new ResizeObserver(updateSize)
        : null;
    if (observer && stageRef.current) {
      observer.observe(stageRef.current);
    }
    window.addEventListener("resize", updateSize);

    return () => {
      mqMobile.removeEventListener("change", updateMobile);
      window.removeEventListener("resize", updateSize);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mqReduced.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mqReduced.addEventListener("change", onMotionChange);

    // Offscreen WebGL canvas (with 2D fallback)
    const offscreen = document.createElement("canvas");
    offscreen.width = 900;
    offscreen.height = 360;

    let gl: WebGLRenderingContext | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let fallbackCtx: CanvasRenderingContext2D | null = null;

    try {
      const ctx = offscreen.getContext("webgl", {
        alpha: false,
        antialias: false,
        powerPreference: "high-performance",
      });
      if (ctx) {
        const vs = compileShader(ctx, ctx.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compileShader(ctx, ctx.FRAGMENT_SHADER, FRAGMENT_SHADER);
        if (vs && fs) {
          const program = ctx.createProgram();
          if (program) {
            ctx.attachShader(program, vs);
            ctx.attachShader(program, fs);
            ctx.linkProgram(program);
            if (ctx.getProgramParameter(program, ctx.LINK_STATUS)) {
              ctx.useProgram(program);
              const buf = ctx.createBuffer();
              ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
              ctx.bufferData(
                ctx.ARRAY_BUFFER,
                new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
                ctx.STATIC_DRAW,
              );
              const aPos = ctx.getAttribLocation(program, "aPosition");
              ctx.enableVertexAttribArray(aPos);
              ctx.vertexAttribPointer(aPos, 2, ctx.FLOAT, false, 0, 0);
              uTimeLoc = ctx.getUniformLocation(program, "uTime");
              uResLoc = ctx.getUniformLocation(program, "uResolution");
              gl = ctx;
            }
          }
        }
      }
    } catch {
      gl = null;
    }

    if (!gl) {
      fallbackCtx = offscreen.getContext("2d");
      if (fallbackCtx) {
        drawFallbackGradient(fallbackCtx, offscreen.width, offscreen.height);
      }
    }

    let rafId = 0;
    let smoothP = 0;
    let lastReportedP = -1;
    const startMs = performance.now();

    const tick = (now: number) => {
      const outer = outerRef.current;
      if (outer) {
        const rect = outer.getBoundingClientRect();
        const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
        const rawP = clamp01(-rect.top / scrollable);

        if (reducedMotion) {
          smoothP = rawP;
        } else {
          smoothP += (rawP - smoothP) * 0.085;
          if (Math.abs(rawP - smoothP) < 0.0005) smoothP = rawP;
        }

        if (Math.abs(smoothP - lastReportedP) > 0.001) {
          lastReportedP = smoothP;
          setProgress(smoothP);
        }
      }

      // Render shader (or fallback) onto offscreen canvas
      if (gl && uTimeLoc && uResLoc) {
        const elapsed = reducedMotion ? 0 : (now - startMs) / 1000;
        gl.viewport(0, 0, offscreen.width, offscreen.height);
        gl.uniform1f(uTimeLoc, elapsed);
        gl.uniform2f(uResLoc, offscreen.width, offscreen.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (fallbackCtx) {
        drawFallbackGradient(fallbackCtx, offscreen.width, offscreen.height);
      }

      // Blit unified overlay canvas while visible
      const overlayAlpha = 1 - smoothstep(0.26, 0.38, smoothP);
      const overlayCanvas = overlayCanvasRef.current;
      if (overlayCanvas && overlayAlpha > 0.01) {
        const oCtx = overlayCanvas.getContext("2d");
        if (oCtx) {
          oCtx.drawImage(
            offscreen,
            0,
            0,
            overlayCanvas.width,
            overlayCanvas.height,
          );
        }
      }

      // Blit 1/3 slices onto each card front canvas while flip < 0.55
      const sliceW = offscreen.width / 3;
      for (let i = 0; i < 3; i++) {
        const [fStart, fEnd] = FLIP_WINDOWS[i];
        const flip = smoothstep(fStart, fEnd, smoothP);
        if (flip < 0.55) {
          const fc = frontCanvasRefs.current[i];
          if (fc) {
            const fCtx = fc.getContext("2d");
            if (fCtx) {
              fCtx.drawImage(
                offscreen,
                i * sliceW,
                0,
                sliceW,
                offscreen.height,
                0,
                0,
                fc.width,
                fc.height,
              );
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      mqReduced.removeEventListener("change", onMotionChange);
      if (gl) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, []);

  const p = progress;
  const heroOpacity = 1 - smoothstep(0.22, 0.34, p);
  const heroLift = smoothstep(0.22, 0.34, p) * -28;
  const overlayAlpha = 1 - smoothstep(0.26, 0.38, p);
  const split = smoothstep(0.30, 0.56, p);

  const stageW = stageSize.width;
  const stageH = stageSize.height;
  const desktopGap = Math.max(16, Math.min(28, stageW * 0.02));
  const maxDesktopH = header
    ? Math.min(stageSize.viewportH * 0.52, stageH * 1.08)
    : Math.min(stageSize.viewportH * 0.65, stageH * 1.12);
  const desktopCardH = lerp(stageH, maxDesktopH, split);

  const handlePlanClick = (plan: Plan) => {
    onSelectPlan?.(plan);
  };

  return (
    <section
      ref={outerRef}
      className="relative h-[420vh] bg-background/0 text-foreground md:h-[460vh]"
    >
      <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden px-3 pt-20 pb-6 sm:px-4">
        {header ? (
          <div
            className="relative z-20 mb-4 w-full max-w-3xl shrink-0 text-center transition-opacity duration-200 md:mb-6"
            style={{
              opacity: isMobile ? 1 - smoothstep(0.24, 0.44, p) : 1,
              pointerEvents: isMobile && p > 0.35 ? "none" : "auto",
            }}
          >
            {header}
          </div>
        ) : null}

        {/* Center stage (5:2 on desktop, comfortable height on mobile) */}
        <div
          ref={stageRef}
          className="relative z-10 h-[270px] w-[min(94vw,1240px)] md:h-auto md:aspect-[5/2] md:w-[min(92vw,1240px,132vh)]"
          style={{ perspective: "1600px" }}
        >
          {/* Unified 5:2 WebGL overlay card (Phase 1 -> cross-fade out) */}
          <div
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[24px] border border-[#1d1b16]/15 shadow-[0_30px_80px_rgba(24,8,4,0.22)] md:rounded-[28px]"
            style={{
              opacity: overlayAlpha,
              visibility: overlayAlpha > 0.01 ? "visible" : "hidden",
            }}
          >
            <canvas
              ref={overlayCanvasRef}
              width={900}
              height={360}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-[#1d1b16] sm:px-6"
              style={{
                opacity: heroOpacity,
                transform: `translate3d(0, ${heroLift}px, 0)`,
              }}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1d1b16]/15 bg-[#fffdf8]/75 px-3 py-1 text-[0.64rem] font-bold uppercase tracking-[0.12em] text-[#1d1b16] backdrop-blur-md sm:px-3.5 sm:text-[0.7rem]">
                <LockOpen className="size-3 text-[#ff5c35] sm:size-3.5" />
                Free Plan Limits Reached
              </span>
              <h2
                className="mt-3 max-w-2xl text-[clamp(1.3rem,3.4vw,3rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#1d1b16] sm:mt-4"
                style={{ fontFamily: "var(--font-display, var(--font-dm-sans, inherit))" }}
              >
                Scale your outreach without changing your workflow.
              </h2>
              <p className="mt-2 max-w-xl text-[clamp(0.74rem,1.15vw,0.98rem)] font-medium leading-relaxed text-[#180804]/85 sm:mt-3">
                Keep your Google Sheets and n8n setup. Unlock higher daily
                sends, multiple sender identities, and scheduled campaigns.
              </p>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#1d1b16] bg-[#1d1b16] px-3.5 py-1.5 text-[0.68rem] font-bold text-[#fffdf8] shadow-[0_3px_0_rgba(29,27,22,0.16)] sm:mt-5 sm:px-4 sm:text-[0.74rem]">
                <Sparkles className="size-3.5 text-[#d9f36b]" />
                Scroll to explore plans
              </span>
            </div>
          </div>

          {/* 3 Split + Flip Cards */}
          <div className="relative h-full w-full" style={{ transformStyle: "preserve-3d" }}>
            {plans.map((plan, index) => {
              const [fStart, fEnd] = FLIP_WINDOWS[index];
              const flip = smoothstep(fStart, fEnd, p);
              const theme = CARD_THEMES[index];

              // Preview label fades in during split (0.32 -> 0.72), fades out on flip
              const previewIn = smoothstep(0.32, 0.54, p);
              const previewOut = 1 - smoothstep(fStart, fStart + 0.1, p);
              const previewAlpha = clamp01(previewIn * previewOut);

              // Geometry interpolation (Desktop vs Mobile)
              let cardStyle: React.CSSProperties;
              if (!isMobile) {
                const slotW = stageW / 3;
                const spreadW = (stageW - desktopGap * 2) / 3;
                const cardW = lerp(slotW, spreadW, split);
                const targetX = index * (spreadW + desktopGap);
                const startX = index * slotW;
                const tx = lerp(startX, targetX, split);

                const arcY = index === 1 ? -6 * split : 4 * split;
                const centerOffsetY = -(desktopCardH - stageH) / 2;
                const ty = centerOffsetY + arcY;

                const rOuter = lerp(28, 24, split);
                const rInner = lerp(0, 24, split);
                const tl = index === 0 ? rOuter : rInner;
                const tr = index === 2 ? rOuter : rInner;
                const br = index === 2 ? rOuter : rInner;
                const bl = index === 0 ? rOuter : rInner;

                const tz = Math.sin(flip * Math.PI) * 78;
                const rx = Math.sin(flip * Math.PI) * -5;
                const ry = flip * 180;

                cardStyle = {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: `${cardW}px`,
                  height: `${desktopCardH}px`,
                  borderRadius: `${tl}px ${tr}px ${br}px ${bl}px`,
                  transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg)`,
                  transformStyle: "preserve-3d",
                };
              } else {
                // Mobile: morph from 3 horizontal thirds into 3 stacked vertical cards
                const startW = stageW / 3;
                const startX = index * startW;
                const cardW = lerp(startW, stageW, split);
                const tx = lerp(startX, 0, split);
                const stackedGap = 10;
                const availableStackH = Math.max(460, stageSize.viewportH - 110);
                const stackedH = Math.min(
                  196,
                  Math.floor((availableStackH - stackedGap * 2) / 3),
                );
                const totalStackH = stackedH * 3 + stackedGap * 2;
                const stackTop = (stageH - totalStackH) / 2 - (header ? 24 : 0);
                const targetY = stackTop + index * (stackedH + stackedGap);
                const ty = lerp(0, targetY, split);
                const cardH = lerp(stageH, stackedH, split);

                const rOuter = lerp(24, 20, split);
                const rInner = lerp(0, 20, split);
                const tl = index === 0 ? rOuter : rInner;
                const tr = index === 2 ? rOuter : rInner;
                const br = index === 2 ? rOuter : rInner;
                const bl = index === 0 ? rOuter : rInner;

                const tz = Math.sin(flip * Math.PI) * 48;
                const rx = Math.sin(flip * Math.PI) * -4;
                const ry = flip * 180;

                cardStyle = {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: `${cardW}px`,
                  height: `${cardH}px`,
                  borderRadius: `${tl}px ${tr}px ${br}px ${bl}px`,
                  transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg)`,
                  transformStyle: "preserve-3d",
                };
              }

              return (
                <div key={plan.id} style={cardStyle}>
                  {/* Front face (shader slice + tier preview) */}
                  <div
                    className="absolute inset-0 overflow-hidden border border-[#1d1b16]/15 shadow-[0_20px_50px_rgba(24,8,4,0.16)]"
                    style={{
                      borderRadius: "inherit",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <canvas
                      ref={(el) => {
                        frontCanvasRefs.current[index] = el;
                      }}
                      width={300}
                      height={360}
                      className="h-full w-full object-cover"
                    />
                    <div
                      className="absolute inset-0 flex flex-col justify-between p-5 text-[#fffdf8]"
                      style={{ opacity: previewAlpha }}
                    >
                      <div className="flex items-center justify-between text-[0.7rem] font-bold uppercase tracking-[0.12em]">
                        <span className="rounded-full border border-[#1d1b16]/15 bg-[#fffdf8]/75 px-2.5 py-1 text-[#1d1b16] backdrop-blur-md">
                          0{index + 1} / {plan.name}
                        </span>
                      </div>
                      <div>
                        <p
                          className="text-[clamp(1.5rem,2.6vw,2.2rem)] font-extrabold leading-none tracking-[-0.03em]"
                          style={{
                            fontFamily:
                              "var(--font-display, var(--font-dm-sans, inherit))",
                          }}
                        >
                          {formatInr(plan.price)}
                          <span className="ml-1.5 text-xs font-semibold text-[#f7f3ea]/80">
                            {plan.cadence}
                          </span>
                        </p>
                        <p className="mt-2 text-[0.72rem] font-semibold text-[#f7f3ea]/80">
                          Keep scrolling to flip
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Back face (interactive pricing card) */}
                  <div
                    className={`absolute inset-0 flex flex-col overflow-hidden border ${theme.bg}`}
                    style={{
                      borderRadius: "inherit",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                      pointerEvents: flip > 0.65 ? "auto" : "none",
                    }}
                  >
                    {/* Top gradient strip */}
                    <div className={`h-1.5 w-full bg-gradient-to-r ${theme.strip}`} />

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[0.68rem] font-bold opacity-60">
                              0{index + 1}
                            </span>
                            <h3
                              className="text-[1.05rem] font-extrabold tracking-[-0.025em] md:hidden"
                              style={{
                                fontFamily:
                                  "var(--font-display, var(--font-dm-sans, inherit))",
                              }}
                            >
                              {plan.name}
                            </h3>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.08em] sm:text-[0.64rem] ${theme.badge}`}
                          >
                            {theme.badgeLabel}
                          </span>
                        </div>

                        <h3
                          className="mt-3 hidden text-[1.25rem] font-extrabold tracking-[-0.025em] md:block"
                          style={{
                            fontFamily:
                              "var(--font-display, var(--font-dm-sans, inherit))",
                          }}
                        >
                          {plan.name}
                        </h3>

                        <div className="mt-1.5 flex items-baseline gap-1.5 md:mt-2">
                          <span
                            className="text-[1.65rem] font-extrabold leading-none tracking-[-0.04em] sm:text-[2.2rem] md:text-[2.4rem]"
                            style={{
                              fontFamily:
                                "var(--font-display, var(--font-dm-sans, inherit))",
                            }}
                          >
                            {formatInr(plan.price)}
                          </span>
                          <span className={`text-[0.7rem] font-semibold sm:text-xs ${theme.muted}`}>
                            {plan.cadence}
                          </span>
                          <span className={`ml-auto text-[0.68rem] font-bold md:hidden ${theme.muted}`}>
                            {plan.dailyLimit}
                          </span>
                        </div>

                        <p className={`mt-1.5 hidden text-[0.78rem] leading-relaxed md:block ${theme.muted}`}>
                          {plan.description} ·{" "}
                          <span className="font-bold">{plan.dailyLimit}</span>
                        </p>

                        <div className={`my-2.5 h-px md:my-4 ${theme.divider}`} />

                        <ul className="grid grid-cols-2 gap-x-2 gap-y-1.5 md:grid-cols-1 md:space-y-2">
                          {plan.features.map((feature) => (
                            <li
                              key={feature}
                              className="flex items-center gap-1.5 text-[0.7rem] font-medium md:gap-2 md:text-[0.8rem]"
                            >
                              <span
                                className={`grid size-3.5 shrink-0 place-items-center rounded-full md:size-4 ${theme.checkBg}`}
                              >
                                <Check className="size-2 md:size-2.5" strokeWidth={3} />
                              </span>
                              <span className="truncate">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePlanClick(plan)}
                        className={`mt-2.5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border text-[0.74rem] font-bold transition-transform hover:-translate-y-0.5 md:mt-4 md:h-10 md:text-[0.8rem] ${theme.cta}`}
                      >
                        {plan.cta}
                        <ArrowRight className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
