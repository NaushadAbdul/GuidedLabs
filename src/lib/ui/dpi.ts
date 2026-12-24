'use client';

import { useEffect, useState } from 'react';

export type DpiTier = 'standard' | 'hidpi' | 'ultra-hidpi';
export type DeviceClass = 'mobile' | 'tablet' | 'desktop' | 'wide';

export interface DeviceDpiProfile {
  rawDpr: number;
  tier: DpiTier;
  deviceClass: DeviceClass;
  canvasDpr: number;
  shaderDpr: number;
  isTouch: boolean;
  reducedMotion: boolean;
}

const DEFAULT_PROFILE: DeviceDpiProfile = {
  rawDpr: 1,
  tier: 'standard',
  deviceClass: 'desktop',
  canvasDpr: 1,
  shaderDpr: 1,
  isTouch: false,
  reducedMotion: false,
};

/**
 * Computes an adaptive DPI/DPR profile based on display pixel density,
 * viewport width, pointer modality, and hardware concurrency so visuals remain
 * razor-sharp on Retina/4K screens without overheating 3x mobile GPUs.
 */
export function getDeviceDpiProfile(): DeviceDpiProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;

  const rawDpr = Math.max(1, window.devicePixelRatio || 1);
  const width = window.innerWidth || 1280;
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const reducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memoryGb = nav.deviceMemory ?? 4;
  const lowPower = cores <= 2 || memoryGb <= 2 || reducedMotion;

  let deviceClass: DeviceClass = 'desktop';
  if (width < 640) deviceClass = 'mobile';
  else if (width < 1024) deviceClass = 'tablet';
  else if (width >= 1536) deviceClass = 'wide';

  let tier: DpiTier = 'standard';
  if (rawDpr >= 2.25) tier = 'ultra-hidpi';
  else if (rawDpr >= 1.25) tier = 'hidpi';

  // Crisp UI edge shaders (e.g. SpecularButton): up to 2x on desktop/tablet, 1.5x cap on 3x phones
  const canvasDpr = lowPower
    ? Math.min(rawDpr, 1.25)
    : deviceClass === 'mobile'
      ? Math.min(rawDpr, 1.5)
      : Math.min(rawDpr, 2);

  // Full-viewport shader backdrops (e.g. MoltenMetal): balance crispness & 60fps fill-rate
  const shaderDpr = lowPower || deviceClass === 'mobile'
    ? 1
    : rawDpr >= 2 && cores >= 6
      ? 1.5
      : rawDpr >= 1.25
        ? 1.25
        : 1;

  return {
    rawDpr,
    tier,
    deviceClass,
    canvasDpr,
    shaderDpr,
    isTouch,
    reducedMotion,
  };
}

/**
 * Syncs root CSS custom properties (`--device-dpr`, `--hairline-px`,
 * `data-dpi-tier`, `data-device-class`) on `<html>` for DPI-aware styling.
 */
export function applyRootDpiProperties(profile: DeviceDpiProfile): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const clampedDpr = Math.min(2, Math.max(1, profile.rawDpr));
  root.style.setProperty('--device-dpr', String(Number(profile.rawDpr.toFixed(2))));
  root.style.setProperty('--hairline-px', `${(1 / clampedDpr).toFixed(3)}px`);
  root.setAttribute('data-dpi-tier', profile.tier);
  root.setAttribute('data-device-class', profile.deviceClass);
}

/**
 * Reactive hook that updates whenever the viewport resizes or the browser window
 * moves across monitors with different DPI scaling factors.
 */
export function useDeviceDpi(): DeviceDpiProfile {
  const [profile, setProfile] = useState<DeviceDpiProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    let raf = 0;
    let dppxMq: MediaQueryList | null = null;

    const update = () => {
      const next = getDeviceDpiProfile();
      applyRootDpiProperties(next);
      setProfile((prev) =>
        prev.rawDpr === next.rawDpr &&
        prev.tier === next.tier &&
        prev.deviceClass === next.deviceClass &&
        prev.canvasDpr === next.canvasDpr &&
        prev.shaderDpr === next.shaderDpr &&
        prev.isTouch === next.isTouch &&
        prev.reducedMotion === next.reducedMotion
          ? prev
          : next
      );
      bindResolutionListener();
    };

    const onResize = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        update();
      });
    };

    const bindResolutionListener = () => {
      if (dppxMq) {
        dppxMq.removeEventListener('change', update);
        dppxMq = null;
      }
      if (typeof window.matchMedia === 'function') {
        dppxMq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
        dppxMq.addEventListener('change', update);
      }
    };

    update();
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      if (dppxMq) dppxMq.removeEventListener('change', update);
    };
  }, []);

  return profile;
}
