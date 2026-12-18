'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/components/theme/ThemeProvider';

const PARTICLE_COUNT = 2400;

interface ParticleBuffers {
  u: Float32Array;
  v: Float32Array;
  layer: Uint8Array;
  seed: Float32Array;
  sizeBias: Float32Array;
}

function createParticleBuffers(): ParticleBuffers {
  const u = new Float32Array(PARTICLE_COUNT);
  const v = new Float32Array(PARTICLE_COUNT);
  const layer = new Uint8Array(PARTICLE_COUNT);
  const seed = new Float32Array(PARTICLE_COUNT);
  const sizeBias = new Float32Array(PARTICLE_COUNT);

  // Deterministic pseudo-random helper so hydration/static captures stay clean
  let s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // Concentrate slightly more dots into the volumetric crest zone on the center-right
    const rawU = rand();
    u[i] = rawU < 0.62 ? Math.pow(rawU / 0.62, 0.72) : (rawU - 0.62) / 0.38;
    // Clustered cross-ribbon distribution (bell-like spread around ribbon spine)
    const r1 = rand();
    const r2 = rand();
    v[i] = (r1 + r2) * 0.5 - 0.5;
    layer[i] = i % 3; // 0: main wave stream, 1: swirling right cloud dome, 2: fine mist halo
    seed[i] = rand() * Math.PI * 2;
    sizeBias[i] = 0.65 + rand() * 1.15;
  }

  return { u, v, layer, seed, sizeBias };
}

export function DotWaveBackground() {
  const pathname = usePathname();
  const isHome =
    pathname === '/' ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/paths') ||
    pathname.startsWith('/courses') ||
    pathname.startsWith('/playground') ||
    pathname.startsWith('/ai-lab') ||
    pathname.startsWith('/projects') ||
    pathname.startsWith('/achievements') ||
    pathname.startsWith('/profile') ||
    pathname.startsWith('/assessment');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef<'dark' | 'light'>(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (isHome) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const buffers = createParticleBuffers();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: 0.65, y: 0.5, tx: 0.65, ty: 0.5, active: false };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(1, width);
      pointer.ty = e.clientY / Math.max(1, height);
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.tx = 0.65;
      pointer.ty = 0.5;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let rafId = 0;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = reducedMotion ? 2.4 : (now - startTime) * 0.00055;
      const isDark = themeRef.current === 'dark';

      // Smooth camera pointer inertia
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      const camYaw = (pointer.x - 0.5) * 0.36;
      const camPitch = (pointer.y - 0.5) * 0.24;

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);

      // Soft atmospheric emerald bloom matching the top-center-right volumetric wash
      if (isDark) {
        const bgGrad = ctx.createLinearGradient(0, 0, width * 0.3, height);
        bgGrad.addColorStop(0, '#020b05');
        bgGrad.addColorStop(0.5, '#04140a');
        bgGrad.addColorStop(1, '#020705');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const glowTop = ctx.createRadialGradient(
          width * (0.58 + (pointer.x - 0.5) * 0.08),
          height * 0.14,
          10,
          width * 0.58,
          height * 0.32,
          Math.max(width, height) * 0.72
        );
        glowTop.addColorStop(0, 'rgba(34, 197, 94, 0.26)');
        glowTop.addColorStop(0.35, 'rgba(16, 185, 129, 0.12)');
        glowTop.addColorStop(0.7, 'rgba(6, 78, 59, 0.05)');
        glowTop.addColorStop(1, 'rgba(2, 8, 5, 0)');
        ctx.fillStyle = glowTop;
        ctx.fillRect(0, 0, width, height);

        const glowCrest = ctx.createRadialGradient(
          width * 0.74,
          height * 0.56,
          15,
          width * 0.74,
          height * 0.56,
          Math.max(width, height) * 0.45
        );
        glowCrest.addColorStop(0, 'rgba(74, 222, 128, 0.18)');
        glowCrest.addColorStop(0.45, 'rgba(16, 185, 129, 0.07)');
        glowCrest.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glowCrest;
        ctx.fillRect(0, 0, width, height);
      } else {
        const lightGrad = ctx.createRadialGradient(
          width * 0.65,
          height * 0.25,
          20,
          width * 0.6,
          height * 0.4,
          Math.max(width, height) * 0.8
        );
        lightGrad.addColorStop(0, 'rgba(16, 185, 129, 0.11)');
        lightGrad.addColorStop(0.55, 'rgba(99, 102, 241, 0.04)');
        lightGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
        ctx.fillStyle = lightGrad;
        ctx.fillRect(0, 0, width, height);
      }

      if (isDark) {
        ctx.globalCompositeOperation = 'lighter';
      }

      const cosY = Math.cos(camYaw);
      const sinY = Math.sin(camYaw);
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);

      const fov = Math.max(width, height) * 0.82;
      const worldScaleX = width * 0.86;
      const worldScaleY = height * 0.52;
      const cursorWorldX = (pointer.x - 0.5) * worldScaleX;
      const cursorWorldY = (pointer.y - 0.5) * worldScaleY;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const uVal = buffers.u[i];
        const vVal = buffers.v[i];
        const kind = buffers.layer[i];
        const phase = buffers.seed[i];

        let wx = 0;
        let wy = 0;
        let wz = 0;
        let energy = 0.5;

        if (kind === 0) {
          // Flowing continuous wave ribbon sweeping left -> right
          const px = (uVal - 0.42) * worldScaleX;
          const wave1 = Math.sin(uVal * 7.2 - t * 1.45 + vVal * 4.2);
          const wave2 = Math.cos(uVal * 11.5 + t * 1.05 + phase * 0.35);
          const fold = Math.sin(vVal * 9.0 + uVal * 5.0 - t * 1.2);

          wx = px + wave2 * 26;
          wy =
            (vVal * 0.48 * worldScaleY) +
            wave1 * (height * 0.14) +
            fold * (height * 0.045) +
            Math.sin(uVal * 3.1 + t * 0.7) * (height * 0.05);
          wz = 180 + wave2 * 165 + vVal * 260 + fold * 70;
          energy = 0.45 + Math.max(0, wave1 * 0.35 + (1 - Math.abs(vVal) * 2) * 0.25);
        } else if (kind === 1) {
          // Dense swirling 3D dome / vortex nebula on the center-right (as in DOTDNA visual)
          const theta = uVal * Math.PI * 3.2 + t * 0.55 + phase * 0.2;
          const radius = (0.14 + Math.abs(vVal) * 0.85) * Math.min(width, height) * 0.42;
          const swirlY = Math.sin(theta * 1.7 + t * 1.1) * radius * 0.52;
          const ripple = Math.cos(radius * 0.022 - t * 2.1 + phase);

          wx = width * 0.19 + Math.cos(theta) * radius * 1.25 + ripple * 16;
          wy = height * 0.02 + swirlY + vVal * (height * 0.38) + Math.sin(t + phase) * 14;
          wz = 135 + Math.sin(theta) * radius * 0.9 + ripple * 65;
          energy = 0.55 + Math.max(0, (ripple + 1) * 0.22);
        } else {
          // Ambient bioluminescent mist particles drifting softly across the canvas
          const driftX = ((uVal + t * 0.04) % 1) - 0.5;
          const driftY = Math.sin(phase + t * 0.9 + uVal * 5.0);
          wx = driftX * width * 1.05;
          wy = vVal * height * 0.9 + driftY * 32;
          wz = 240 + Math.cos(phase + t * 0.6) * 180;
          energy = 0.28 + Math.max(0, driftY * 0.25);
        }

        // Gentle cursor wave deflection
        if (pointer.active) {
          const dx = wx - cursorWorldX;
          const dy = wy - cursorWorldY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 38000 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const push = (1 - dist / 195) * 28;
            wx += (dx / dist) * push;
            wy += (dy / dist) * push;
            wz -= push * 1.6;
            energy = Math.min(1.0, energy + (1 - dist / 195) * 0.38);
          }
        }

        // Camera yaw + pitch rotation around screen center
        const rx = wx * cosY - wz * sinY;
        const rz1 = wx * sinY + wz * cosY;
        const ry = wy * cosP - rz1 * sinP;
        const rz = wy * sinP + rz1 * cosP;

        const denom = fov + rz;
        if (denom <= 20) continue;
        const scale = fov / denom;
        const sx = width * 0.5 + rx * scale;
        const sy = height * 0.52 + ry * scale;

        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

        const depthAlpha = Math.max(0.12, Math.min(1, 1.28 - rz / 620));
        const dotRadius = Math.max(0.55, buffers.sizeBias[i] * scale * (kind === 1 ? 1.85 : 1.45));
        const twinkle = 0.8 + 0.2 * Math.sin(t * 4.0 + phase);
        const alpha = depthAlpha * twinkle * (isDark ? 0.32 + energy * 0.56 : 0.18 + energy * 0.28);

        if (isDark) {
          if (energy > 0.78) {
            // Radiant neon lime-emerald crest dots
            ctx.fillStyle = `rgba(163, 230, 53, ${alpha.toFixed(3)})`;
          } else if (energy > 0.52) {
            // Vibrant emerald dots
            ctx.fillStyle = `rgba(74, 222, 128, ${alpha.toFixed(3)})`;
          } else {
            // Deep oceanic emerald valley dots
            ctx.fillStyle = `rgba(16, 185, 129, ${(alpha * 0.82).toFixed(3)})`;
          }
        } else {
          ctx.fillStyle =
            energy > 0.7
              ? `rgba(5, 150, 105, ${alpha.toFixed(3)})`
              : `rgba(13, 148, 136, ${(alpha * 0.85).toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(sx, sy, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        startTime = performance.now() - 1200;
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isHome]);

  if (isHome) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
