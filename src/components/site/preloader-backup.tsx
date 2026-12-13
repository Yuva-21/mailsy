"use client";

/**
 * Backup: experimental 3D entry screen.
 *
 * This was the draggable logo / wordmark / button scene where pieces fell into
 * a liquid pool and the user clicked "Enter Mailsy". It is intentionally not
 * mounted. The production preloader lives in `preloader.tsx`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { AnimatePresence, motion } from "motion/react";
import * as THREE from "three";

const LIQUID_FILL_SECONDS = 0.7;
const DROP_HOLD_SECONDS = 0.3;

/* ---------- GLSL Shaders ---------- */

const BG_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BG_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float t = uTime * 0.22;
    float n1 = noise(vUv * 3.0 + vec2(t, -t * 0.6));
    float n2 = noise(vUv * 4.5 + vec2(-t * 0.7, t * 0.8) + n1);

    vec3 paper = vec3(0.9686, 0.9529, 0.9176); // #f7f3ea
    vec3 peach = vec3(1.0, 0.882, 0.835);      // #ffe1d5
    vec3 sky   = vec3(0.768, 0.917, 1.0);      // #c4eaff
    vec3 lime  = vec3(0.86, 0.95, 0.48);

    vec3 col = mix(paper, peach, smoothstep(0.25, 0.82, n1) * 0.72);
    col = mix(col, sky, smoothstep(0.45, 0.92, n2) * 0.45);
    col = mix(col, lime, smoothstep(0.75, 0.98, n1 * n2) * 0.25);

    float grain = hash12(gl_FragCoord.xy + fract(uTime * 0.4) * 19.0) - 0.5;
    col += grain * 0.025;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const LIQUID_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vCrest;

  uniform float uTime;
  uniform float uSplashX1;
  uniform float uSplashAmp1;
  uniform float uSplashX2;
  uniform float uSplashAmp2;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Only displace along the top edge (uv.y near 1.0)
    float topMask = smoothstep(0.15, 1.0, uv.y);

    float waveA = sin(uv.x * 9.0 + uTime * 2.5) * 0.095;
    float waveB = cos(uv.x * 16.0 - uTime * 3.4) * 0.05;

    float d1 = abs(uv.x - uSplashX1);
    float splash1 = cos(d1 * 24.0 - uTime * 11.0) * exp(-d1 * 7.5) * uSplashAmp1;

    float d2 = abs(uv.x - uSplashX2);
    float splash2 = cos(d2 * 24.0 - uTime * 11.0) * exp(-d2 * 7.5) * uSplashAmp2;

    float totalWave = (waveA + waveB + splash1 + splash2) * topMask;
    pos.y += totalWave;
    vCrest = clamp(totalWave * 2.2 + 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const LIQUID_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying float vCrest;

  uniform float uTime;
  uniform float uAlpha;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float t = uTime * 0.65;
    float swirl = noise(vec2(vUv.x * 5.0 + t * 0.4, vUv.y * 4.0 - t * 0.5));
    float caustic = noise(vec2(vUv.x * 9.0 - t * 0.6, vUv.y * 6.0 + swirl * 1.4));

    vec3 deepOrange  = vec3(0.878, 0.247, 0.102); // rich vermilion base
    vec3 brandOrange = vec3(1.0, 0.3608, 0.2078); // #ff5c35
    vec3 brightTangerine = vec3(1.0, 0.58, 0.31);
    vec3 foamHighlight = vec3(1.0, 0.905, 0.78);

    vec3 col = mix(deepOrange, brandOrange, smoothstep(0.0, 0.85, vUv.y));
    col = mix(col, brightTangerine, smoothstep(0.45, 0.95, caustic) * 0.55);

    // Bright glossy surface rim along the top crest
    float rim = smoothstep(0.92, 1.0, vUv.y);
    col = mix(col, foamHighlight, rim * (0.45 + 0.35 * vCrest));

    float grain = hash12(gl_FragCoord.xy + fract(uTime) * 13.0) - 0.5;
    col += grain * 0.024;

    gl_FragColor = vec4(col, uAlpha);
  }
`;

/* ---------- Procedural 3D Textures ---------- */

function createBrandTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Flat brand row: logo tile and wordmark sit side by side on one plane.
  const tile = 300;
  const tileX = 12;
  const tileY = (canvas.height - tile) / 2;

  ctx.fillStyle = "#ff5c35";
  ctx.beginPath();
  ctx.roundRect(tileX, tileY, tile, tile, 74);
  ctx.fill();
  ctx.strokeStyle = "#1d1b16";
  ctx.lineWidth = 16;
  ctx.stroke();

  // Ivory envelope glyph
  ctx.strokeStyle = "#fffdf8";
  ctx.lineWidth = 20;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const ex = tileX + 62;
  const ey = tileY + 92;
  const ew = tile - 124;
  const eh = tile - 168;
  ctx.beginPath();
  ctx.roundRect(ex, ey, ew, eh, 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ex + 14, ey + 22);
  ctx.lineTo(tileX + tile / 2, ey + 92);
  ctx.lineTo(ex + ew - 14, ey + 22);
  ctx.stroke();

  ctx.fillStyle = "#d9f36b";
  ctx.beginPath();
  ctx.arc(tileX + tile - 52, tileY + 56, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#1d1b16";
  ctx.stroke();

  // Wordmark
  ctx.fillStyle = "#1d1b16";
  ctx.font = '800 196px "Varela Round", ui-rounded, system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("mailsy", tileX + tile + 66, 258);

  // Coral underline beneath the wordmark
  ctx.fillStyle = "#ff5c35";
  ctx.beginPath();
  ctx.roundRect(tileX + tile + 72, 292, 452, 18, 9);
  ctx.fill();

  // Eyebrow
  ctx.fillStyle = "#7c7466";
  ctx.font = '700 34px "Varela Round", ui-rounded, system-ui, sans-serif';
  ctx.fillText("THE N8N-NATIVE STUDIO", tileX + tile + 72, 356);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createTitleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1100;
  canvas.height = 340;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#1d1b16";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = '800 96px "Varela Round", ui-rounded, system-ui, sans-serif';
  ctx.fillText("Your next send", 16, 130);
  ctx.fillText("starts here.", 16, 238);

  ctx.fillStyle = "#ff5c35";
  ctx.beginPath();
  ctx.roundRect(18, 276, 320, 18, 9);
  ctx.fill();

  ctx.fillStyle = "#7c7466";
  ctx.font = '700 30px "Varela Round", ui-rounded, system-ui, sans-serif';
  ctx.fillText("WRITE ONCE · SEND PERSONALLY", 370, 298);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createButtonTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 700;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Flat lime pill, no extrusion
  ctx.fillStyle = "#d9f36b";
  ctx.beginPath();
  ctx.roundRect(10, 10, 680, 200, 100);
  ctx.fill();
  ctx.strokeStyle = "#1d1b16";
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.fillStyle = "#1d1b16";
  ctx.font = '800 58px "Varela Round", ui-rounded, system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("ENTER MAILSY", 66, 112);

  // Ink arrow
  const arrowX = 566;
  ctx.beginPath();
  ctx.moveTo(arrowX, 84);
  ctx.lineTo(arrowX + 54, 112);
  ctx.lineTo(arrowX, 140);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createFlatPlaneGeometry(width: number, height: number) {
  return new THREE.PlaneGeometry(width, height, 4, 4);
}

/* ---------- Interactive 3D Physics Scene ---------- */

type BodyKey = "brand" | "title" | "button";

type BodyState = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  halfW: number;
  halfH: number;
  seed: number;
  wasInLiquid: boolean;
};

const BODY_KEYS: BodyKey[] = ["brand", "title", "button"];

function PreloaderScene({
  onCursorChange,
  onEnter,
}: {
  onCursorChange: (cursor: "default" | "grab" | "grabbing" | "pointer") => void;
  onEnter: () => void;
}) {
  const { viewport } = useThree();

  // Flat, billboard-style pieces laid out as a column before they drop.
  const liquidHeight = viewport.height * 0.4;

  const brandW = THREE.MathUtils.clamp(viewport.width * 0.44, 3.4, 6.4);
  const brandH = brandW * (400 / 1200);
  const titleW = THREE.MathUtils.clamp(viewport.width * 0.34, 2.8, 4.8);
  const titleH = titleW * (340 / 1100);
  const buttonW = THREE.MathUtils.clamp(viewport.width * 0.27, 2.4, 3.8);
  const buttonH = buttonW * (220 / 700);

  const brandMeshRef = useRef<THREE.Mesh>(null);
  const titleMeshRef = useRef<THREE.Mesh>(null);
  const buttonMeshRef = useRef<THREE.Mesh>(null);
  const bgMatRef = useRef<THREE.ShaderMaterial>(null);
  const liquidBackMatRef = useRef<THREE.ShaderMaterial>(null);
  const liquidFrontMatRef = useRef<THREE.ShaderMaterial>(null);
  const liquidBackMeshRef = useRef<THREE.Mesh>(null);
  const liquidFrontMeshRef = useRef<THREE.Mesh>(null);

  const dragStateRef = useRef<{
    active: BodyKey | null;
    offsetX: number;
    offsetY: number;
    startClientX: number;
    startClientY: number;
    throwVx: number;
    throwVy: number;
  }>({
    active: null,
    offsetX: 0,
    offsetY: 0,
    startClientX: 0,
    startClientY: 0,
    throwVx: 0,
    throwVy: 0,
  });

  const bodiesRef = useRef<Record<BodyKey, BodyState>>({
    brand: {
      x: 0,
      y: viewport.height * 0.34,
      z: 0.1,
      vx: -0.8,
      vy: 0,
      rx: 0.08,
      ry: -0.16,
      rz: -0.04,
      vrx: 0.26,
      vry: -0.2,
      vrz: 0.12,
      halfW: brandW / 2,
      halfH: brandH / 2,
      seed: 0.6,
      wasInLiquid: false,
    },
    title: {
      x: 0,
      y: viewport.height * 0.1,
      z: 0.16,
      vx: 0.65,
      vy: 0,
      rx: -0.06,
      ry: 0.12,
      rz: 0.05,
      vrx: -0.22,
      vry: 0.28,
      vrz: -0.16,
      halfW: titleW / 2,
      halfH: titleH / 2,
      seed: 2.4,
      wasInLiquid: false,
    },
    button: {
      x: 0,
      y: -viewport.height * 0.02,
      z: 0.22,
      vx: 0.12,
      vy: 0,
      rx: 0.04,
      ry: -0.08,
      rz: -0.03,
      vrx: 0.16,
      vry: -0.22,
      vrz: 0.1,
      halfW: buttonW / 2,
      halfH: buttonH / 2,
      seed: 4.1,
      wasInLiquid: false,
    },
  });

  const bgUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const liquidBackUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSplashX1: { value: 0.35 },
      uSplashAmp1: { value: 0 },
      uSplashX2: { value: 0.65 },
      uSplashAmp2: { value: 0 },
      uAlpha: { value: 0.86 },
    }),
    [],
  );

  const liquidFrontUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSplashX1: { value: 0.35 },
      uSplashAmp1: { value: 0 },
      uSplashX2: { value: 0.65 },
      uSplashAmp2: { value: 0 },
      uAlpha: { value: 0.3 },
    }),
    [],
  );

  const brandTexture = useMemo(() => createBrandTexture(), []);
  const titleTexture = useMemo(() => createTitleTexture(), []);
  const buttonTexture = useMemo(() => createButtonTexture(), []);

  const brandGeometry = useMemo(() => createFlatPlaneGeometry(brandW, brandH), [brandW, brandH]);
  const titleGeometry = useMemo(() => createFlatPlaneGeometry(titleW, titleH), [titleW, titleH]);
  const buttonGeometry = useMemo(
    () => createFlatPlaneGeometry(buttonW, buttonH),
    [buttonW, buttonH],
  );

  useEffect(() => {
    return () => {
      brandTexture.dispose();
      titleTexture.dispose();
      buttonTexture.dispose();
      brandGeometry.dispose();
      titleGeometry.dispose();
      buttonGeometry.dispose();
    };
  }, [
    brandTexture,
    titleTexture,
    buttonTexture,
    brandGeometry,
    titleGeometry,
    buttonGeometry,
  ]);

  // Global pointer release so fast drags always release cleanly
  useEffect(() => {
    const onPointerUp = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      const active = drag.active;
      const body = bodiesRef.current[active];
      body.vx = THREE.MathUtils.clamp(drag.throwVx, -24, 24);
      body.vy = THREE.MathUtils.clamp(drag.throwVy, -24, 24);
      body.vrx = THREE.MathUtils.clamp(-drag.throwVy * 0.18, -5, 5);
      body.vry = THREE.MathUtils.clamp(drag.throwVx * 0.18, -5, 5);
      body.vrz = THREE.MathUtils.clamp(-drag.throwVx * 0.12, -4, 4);
      drag.active = null;
      onCursorChange("default");

      const travelled = Math.hypot(
        event.clientX - drag.startClientX,
        event.clientY - drag.startClientY,
      );
      if (active === "button" && travelled < 8) {
        onEnter();
      }
    };

    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [onCursorChange, onEnter]);

  const handlePointerDown = (which: BodyKey, event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const body = bodiesRef.current[which];
    const worldX = event.point.x;
    const worldY = event.point.y;
    dragStateRef.current = {
      active: which,
      offsetX: body.x - worldX,
      offsetY: body.y - worldY,
      startClientX: event.clientX,
      startClientY: event.clientY,
      throwVx: 0,
      throwVy: 0,
    };
    onCursorChange("grabbing");
  };

  const triggerSplash = (worldX: number, intensity: number) => {
    const backMat = liquidBackMatRef.current;
    const frontMat = liquidFrontMatRef.current;
    if (!backMat || !frontMat) return;
    const uvX = THREE.MathUtils.clamp(
      (worldX + viewport.width / 2) / viewport.width,
      0.05,
      0.95,
    );
    const amp = THREE.MathUtils.clamp(intensity, 0.08, 0.42);
    if (backMat.uniforms.uSplashAmp1.value <= backMat.uniforms.uSplashAmp2.value) {
      backMat.uniforms.uSplashX1.value = uvX;
      backMat.uniforms.uSplashAmp1.value = amp;
      frontMat.uniforms.uSplashX1.value = uvX;
      frontMat.uniforms.uSplashAmp1.value = amp;
    } else {
      backMat.uniforms.uSplashX2.value = uvX;
      backMat.uniforms.uSplashAmp2.value = amp;
      frontMat.uniforms.uSplashX2.value = uvX;
      frontMat.uniforms.uSplashAmp2.value = amp;
    }
  };

  useFrame(({ clock, pointer }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.033);
    const t = clock.getElapsedTime();

    // Phase 1: the brand liquid rises from the bottom edge up to 40vh.
    const fillLinear = Math.min(t / LIQUID_FILL_SECONDS, 1);
    const fill = 1 - Math.pow(1 - fillLinear, 3);
    const currentLiquidHeight = Math.max(liquidHeight * fill, 0.001);
    const liquidCenter = -viewport.height / 2 + currentLiquidHeight / 2;
    const fillScale = currentLiquidHeight / liquidHeight;
    for (const meshRef of [liquidBackMeshRef, liquidFrontMeshRef]) {
      if (meshRef.current) {
        meshRef.current.scale.y = Math.max(fillScale, 0.001);
        meshRef.current.position.y = liquidCenter;
      }
    }

    if (bgMatRef.current) {
      bgMatRef.current.uniforms.uTime.value = t;
    }
    const decay = Math.exp(-3.4 * dt);
    if (liquidBackMatRef.current) {
      liquidBackMatRef.current.uniforms.uTime.value = t;
      liquidBackMatRef.current.uniforms.uSplashAmp1.value *= decay;
      liquidBackMatRef.current.uniforms.uSplashAmp2.value *= decay;
    }
    if (liquidFrontMatRef.current) {
      liquidFrontMatRef.current.uniforms.uTime.value = t;
      liquidFrontMatRef.current.uniforms.uSplashAmp1.value *= decay;
      liquidFrontMatRef.current.uniforms.uSplashAmp2.value *= decay;
    }

    const drag = dragStateRef.current;
    const pointerWorldX = (pointer.x * viewport.width) / 2;
    const pointerWorldY = (pointer.y * viewport.height) / 2;

    const minX = -viewport.width / 2;
    const maxX = viewport.width / 2;
    const minY = -viewport.height / 2;
    const maxY = viewport.height / 2;

    const keys = BODY_KEYS;
    const surfaceY = -viewport.height / 2 + currentLiquidHeight;
    const released = t >= DROP_HOLD_SECONDS;

    for (const key of keys) {
      const b = bodiesRef.current[key];

      if (drag.active === key) {
        const targetX = THREE.MathUtils.clamp(
          pointerWorldX + drag.offsetX,
          minX + b.halfW * 0.65,
          maxX - b.halfW * 0.65,
        );
        const targetY = THREE.MathUtils.clamp(
          pointerWorldY + drag.offsetY,
          minY + b.halfH * 0.65,
          maxY - b.halfH * 0.65,
        );

        const instVx = (targetX - b.x) / Math.max(dt, 0.008);
        const instVy = (targetY - b.y) / Math.max(dt, 0.008);
        drag.throwVx = THREE.MathUtils.lerp(drag.throwVx, instVx, 0.35);
        drag.throwVy = THREE.MathUtils.lerp(drag.throwVy, instVy, 0.35);

        b.x = targetX;
        b.y = targetY;
        b.z = THREE.MathUtils.lerp(b.z, 0.5, 0.18);

        // Responsive 3D tilt while dragging
        b.rx = THREE.MathUtils.lerp(
          b.rx,
          THREE.MathUtils.clamp(-drag.throwVy * 0.035, -0.55, 0.55),
          0.16,
        );
        b.ry = THREE.MathUtils.lerp(
          b.ry,
          THREE.MathUtils.clamp(drag.throwVx * 0.04, -0.65, 0.65),
          0.16,
        );
        b.rz = THREE.MathUtils.lerp(
          b.rz,
          THREE.MathUtils.clamp(-drag.throwVx * 0.02, -0.35, 0.35),
          0.16,
        );
        continue;
      }

      // A short moment of weight before gravity takes over.
      if (!released) {
        b.vy = 0;
        continue;
      }

      // Gravity
      b.vy -= 20.0 * dt;

      const top = b.y + b.halfH;
      const bottom = b.y - b.halfH;
      const submerged = THREE.MathUtils.clamp(
        (surfaceY - bottom) / Math.max(top - bottom, 0.001),
        0,
        1,
      );
      const inLiquid = submerged > 0;

      if (inLiquid) {
        if (!b.wasInLiquid && b.vy < -1.2) {
          triggerSplash(b.x, Math.min(Math.abs(b.vy) * 0.03, 0.4));

          // Liquid dispersion: the splash nudges neighbouring pieces through
          // the fluid instead of rigidly colliding with them.
          for (const otherKey of keys) {
            if (otherKey === key) continue;
            const other = bodiesRef.current[otherKey];
            const dx = other.x - b.x;
            const dist = Math.abs(dx) + 0.001;
            const push = Math.exp(-dist * 0.65) * Math.min(Math.abs(b.vy) * 0.12, 2.2);
            other.vx += Math.sign(dx) * push;
            other.vy -= push * 0.3;
          }
        }

        // Buoyancy scaled by how much of the piece is underwater. The liquid
        // is slightly denser than the pieces, so they float back up if sunk.
        b.vy += 20.0 * 1.22 * submerged * dt;

        // Quadratic + viscous drag: heavier resistance near the surface.
        const speed = Math.hypot(b.vx, b.vy);
        const dragK = 0.06 + 0.5 * submerged;
        b.vx -= b.vx * speed * dragK * dt;
        b.vy -= b.vy * speed * dragK * dt;
        const viscous = Math.exp(-(1.8 * submerged) * dt);
        b.vx *= viscous;
        b.vy *= Math.exp(-(2.4 * submerged) * dt);

        // Wave motion and a slow liquid current keep the pieces drifting.
        const wavePhase = t * 1.8 + b.x * 0.85 + b.seed;
        b.vx += Math.sin(wavePhase) * 1.3 * submerged * dt;
        b.vy += Math.cos(wavePhase * 1.25) * 1.4 * submerged * dt;
        b.vx += Math.sin(t * 0.55 + b.seed) * 0.32 * submerged * dt;

        // Angular drag + wave torque; only strongly self-right near the crest.
        const angularDrag = Math.exp(-(2.2 * submerged + 0.4) * dt);
        b.vrx *= angularDrag;
        b.vry *= angularDrag;
        b.vrz *= angularDrag;
        b.vrx += Math.cos(wavePhase * 0.9) * 0.65 * submerged * dt;
        b.vrz += Math.sin(wavePhase * 0.8) * 0.55 * submerged * dt;

        if (submerged < 0.38) {
          const settle = 1 - Math.exp(-1.1 * (1 - submerged / 0.38) * dt);
          b.rx = THREE.MathUtils.lerp(b.rx, Math.sin(wavePhase * 0.6) * 0.1, settle);
          b.ry = THREE.MathUtils.lerp(b.ry, Math.cos(wavePhase * 0.5) * 0.12, settle);
        }

        b.z = THREE.MathUtils.lerp(b.z, 0.3, 0.06);
      } else {
        b.vx *= Math.exp(-0.18 * dt);
        b.vy *= Math.exp(-0.04 * dt);
        b.vrx *= Math.exp(-0.35 * dt);
        b.vry *= Math.exp(-0.35 * dt);
        b.vrz *= Math.exp(-0.35 * dt);
        b.z = THREE.MathUtils.lerp(b.z, key === "button" ? 0.24 : 0.14, 0.06);
      }
      b.wasInLiquid = inLiquid;

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;

      // Soft screen edges: the liquid absorbs most of the energy.
      if (b.x - b.halfW < minX) {
        b.x = minX + b.halfW;
        b.vx = Math.abs(b.vx) * 0.55;
        b.vrz -= 0.8;
      } else if (b.x + b.halfW > maxX) {
        b.x = maxX - b.halfW;
        b.vx = -Math.abs(b.vx) * 0.55;
        b.vrz += 0.8;
      }

      if (b.y - b.halfH < minY + 0.08) {
        b.y = minY + 0.08 + b.halfH;
        b.vy = Math.abs(b.vy) * 0.35;
      } else if (b.y + b.halfH > maxY + 1.4) {
        b.y = maxY + 1.4 - b.halfH;
        b.vy = -Math.abs(b.vy) * 0.35;
      }
    }

    // Sync transforms to Three.js meshes. There are no piece-to-piece
    // collisions: they are free to overlap, sink and slide through each other.
    const meshRefs: Record<BodyKey, React.RefObject<THREE.Mesh | null>> = {
      brand: brandMeshRef,
      title: titleMeshRef,
      button: buttonMeshRef,
    };
    for (const key of keys) {
      const mesh = meshRefs[key].current;
      if (!mesh) continue;
      const body = bodiesRef.current[key];
      mesh.position.set(body.x, body.y, body.z);
      mesh.rotation.set(body.rx, body.ry, body.rz);
    }
  });

  const liquidCenterY = -viewport.height / 2 + liquidHeight / 2;

  return (
    <>
      <ambientLight intensity={1.35} />
      <directionalLight position={[5, 8, 10]} intensity={1.45} color="#fff7eb" />
      <directionalLight position={[-6, -3, 6]} intensity={0.55} color="#ff855c" />

      {/* Atmospheric GLSL paper gradient background */}
      <mesh position={[0, 0, -4]}>
        <planeGeometry args={[viewport.width * 1.6, viewport.height * 1.6]} />
        <shaderMaterial
          ref={bgMatRef}
          vertexShader={BG_VERTEX}
          fragmentShader={BG_FRAGMENT}
          uniforms={bgUniforms}
          depthWrite={false}
        />
      </mesh>

      {/* Back 40vh GLSL orange liquid plane */}
      <mesh ref={liquidBackMeshRef} position={[0, liquidCenterY, -0.5]} scale={[1, 0.001, 1]}>
        <planeGeometry args={[viewport.width * 1.15, liquidHeight, 96, 12]} />
        <shaderMaterial
          ref={liquidBackMatRef}
          vertexShader={LIQUID_VERTEX}
          fragmentShader={LIQUID_FRAGMENT}
          uniforms={liquidBackUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Flat brand row: logo tile and wordmark on one plane */}
      <mesh
        ref={brandMeshRef}
        geometry={brandGeometry}
        onPointerDown={(event) => handlePointerDown("brand", event)}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (!dragStateRef.current.active) onCursorChange("grab");
        }}
        onPointerOut={() => {
          if (!dragStateRef.current.active) onCursorChange("default");
        }}
      >
        <meshBasicMaterial
          map={brandTexture}
          transparent
          alphaTest={0.02}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Flat headline */}
      <mesh
        ref={titleMeshRef}
        geometry={titleGeometry}
        onPointerDown={(event) => handlePointerDown("title", event)}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (!dragStateRef.current.active) onCursorChange("grab");
        }}
        onPointerOut={() => {
          if (!dragStateRef.current.active) onCursorChange("default");
        }}
      >
        <meshBasicMaterial
          map={titleTexture}
          transparent
          alphaTest={0.02}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Flat Enter pill — click to go home */}
      <mesh
        ref={buttonMeshRef}
        geometry={buttonGeometry}
        onPointerDown={(event) => handlePointerDown("button", event)}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (!dragStateRef.current.active) onCursorChange("pointer");
        }}
        onPointerOut={() => {
          if (!dragStateRef.current.active) onCursorChange("default");
        }}
      >
        <meshBasicMaterial
          map={buttonTexture}
          transparent
          alphaTest={0.02}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Translucent front wave crest so objects visibly dip inside the liquid */}
      <mesh ref={liquidFrontMeshRef} position={[0, liquidCenterY, 0.72]} scale={[1, 0.001, 1]}>
        <planeGeometry args={[viewport.width * 1.15, liquidHeight, 96, 12]} />
        <shaderMaterial
          ref={liquidFrontMatRef}
          vertexShader={LIQUID_VERTEX}
          fragmentShader={LIQUID_FRAGMENT}
          uniforms={liquidFrontUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/* ---------- Main Preloader Shell ---------- */

export function PreloaderBackup() {
  const router = useRouter();
  const [exiting, setExiting] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [cursor, setCursor] = useState<"default" | "grab" | "grabbing" | "pointer">(
    "default",
  );
  const exitingRef = useRef(false);

  const enter = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    if (window.location.pathname !== "/") {
      router.push("/");
    }
  }, [router]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [enter]);

  if (dismissed) return null;

  return (
    <AnimatePresence onExitComplete={() => setDismissed(true)}>
      {!exiting ? (
        <motion.div
          key="mailsy-3d-preloader"
          data-mailsy-preloader
          role="dialog"
          aria-modal="true"
          aria-label="Mailsy entry screen"
          initial={{ y: 0 }}
          exit={{
            y: "-104%",
            transition: { duration: 0.58, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[100] h-dvh w-screen overflow-hidden bg-[#f7f3ea] select-none"
        >
          {/* Fullscreen 3D physics + GLSL orange liquid canvas */}
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, 12], fov: 42 }}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
            style={{ cursor }}
            className="h-full w-full touch-none"
          >
            <PreloaderScene onCursorChange={setCursor} onEnter={enter} />
          </Canvas>

          {/* Interaction prompt */}
          <div className="pointer-events-none absolute left-5 top-5 z-10 inline-flex items-center gap-2 rounded-full border border-[#1d1b16]/15 bg-[#fffdf8]/85 px-3.5 py-1.5 text-[0.68rem] font-bold text-[#4d473c] shadow-sm backdrop-blur">
            <span className="size-2 animate-pulse rounded-full bg-[#ff5c35]" />
            Drag the pieces into the liquid — or click the lime button when you&apos;re ready
          </div>

          {/* Entry hint */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center px-4">
            <p className="rounded-full border border-[#1d1b16]/15 bg-[#fffdf8]/90 px-4 py-2 text-center text-[0.68rem] font-bold text-[#4d473c] shadow-sm backdrop-blur">
              Click the lime <span className="text-[#ff5c35]">ENTER MAILSY</span>{" "}
              block when you&apos;re ready
            </p>
          </div>

          {/* Keyboard / no-WebGL fallback, revealed on focus */}
          <button
            type="button"
            onClick={enter}
            className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-16 focus:z-30 focus:rounded-full focus:border focus:border-[#1d1b16] focus:bg-[#d9f36b] focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-[#1d1b16]"
          >
            Enter Mailsy
          </button>

          {/* Crisp lime bottom edge for the upward wipe */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2 border-t border-[#1d1b16] bg-[#d9f36b]" />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
