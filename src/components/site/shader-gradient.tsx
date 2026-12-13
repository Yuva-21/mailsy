"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";

type ShaderVariant = "hero" | "coral";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uVariant;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0) * 0.18;
    float t = uTime * 0.18;

    float q = fbm(p * 1.45 + vec2(t, -t * 0.7) + ptr);
    float r = fbm(p * 1.9 + q * 1.35 + vec2(-t * 0.6, t * 0.85));
    float field = fbm(p * 1.15 + r * 1.45);

    vec3 color;

    if (uVariant < 0.5) {
      // Hero warm paper / peach / sky / lime atmospheric shader
      vec3 paper = vec3(0.9686, 0.9529, 0.9176); // #f7f3ea
      vec3 peach = vec3(1.0, 0.8706, 0.8235);    // #ffded2
      vec3 sky   = vec3(0.7686, 0.9176, 1.0);    // #c4eaff
      vec3 lime  = vec3(0.8745, 0.9569, 0.4902); // #dff47d

      color = mix(paper, peach, smoothstep(0.28, 0.78, q));
      color = mix(color, sky, smoothstep(0.38, 0.86, r) * 0.78);
      color = mix(color, lime, smoothstep(0.62, 0.94, field) * 0.34);

      // Soft top-edge & bottom-edge fade into #f7f3ea paper
      float vignette = smoothstep(0.0, 0.25, uv.y) * smoothstep(1.0, 0.72, uv.y);
      color = mix(paper, color, 0.62 + 0.38 * vignette);
    } else {
      // Coral CTA vibrant shader
      vec3 coralDeep = vec3(0.925, 0.265, 0.135);
      vec3 coral     = vec3(1.0, 0.3608, 0.2078); // #ff5c35
      vec3 tangerine = vec3(1.0, 0.560, 0.350);
      vec3 limeGlow  = vec3(0.851, 0.953, 0.420); // #d9f36b

      color = mix(coralDeep, coral, smoothstep(0.2, 0.7, q));
      color = mix(color, tangerine, smoothstep(0.45, 0.85, r) * 0.75);
      color = mix(color, limeGlow, smoothstep(0.72, 0.98, field) * 0.24);
    }

    // Subtle organic paper grain texture
    float grain = hash12(gl_FragCoord.xy + fract(uTime * 0.35) * 31.0) - 0.5;
    color += grain * 0.022;

    gl_FragColor = vec4(color, 1.0);
  }
`;

function ShaderPlane({ variant }: { variant: ShaderVariant }) {
  const { size } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const pointerRef = useRef(new THREE.Vector2(0.5, 0.5));

  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uVariant: { value: variant === "coral" ? 1.0 : 0.0 },
    }),
    [variant],
  );

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current.set(
        event.clientX / Math.max(window.innerWidth, 1),
        1 - event.clientY / Math.max(window.innerHeight, 1),
      );
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useFrame(({ clock }) => {
    const mat = matRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = clock.getElapsedTime();
    (mat.uniforms.uResolution.value as THREE.Vector2).set(size.width, size.height);
    (mat.uniforms.uPointer.value as THREE.Vector2).lerp(pointerRef.current, 0.05);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={initialUniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export function ShaderGradientBackdrop({
  variant = "hero",
  className,
}: {
  variant?: ShaderVariant;
  className?: string;
}) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setEnabled(!reduced);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        orthographic
        camera={{ position: [0, 0, 1], zoom: 1 }}
        style={{ width: "100%", height: "100%" }}
      >
        <ShaderPlane variant={variant} />
      </Canvas>
    </div>
  );
}
