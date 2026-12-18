import React from 'react';
import { AVATAR_SEEDS } from '@/lib/constants/academy';

export function AcademyLogo({
  size = 34,
  showWordmark = true,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Original pixel-crest geometric emblem */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="9" fill="url(#ascLogoGrad)" />
        <rect x="3" y="3" width="30" height="30" rx="8" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        {/* Pixel-stepped code chevron + spark node */}
        <rect x="9" y="15" width="4" height="4" rx="1" fill="#E0E7FF" />
        <rect x="13" y="11" width="4" height="4" rx="1" fill="#FFFFFF" />
        <rect x="13" y="19" width="4" height="4" rx="1" fill="#C7D2FE" />
        <rect x="20" y="11" width="4" height="4" rx="1" fill="#38BDF8" />
        <rect x="24" y="15" width="4" height="4" rx="1" fill="#A5F3FC" />
        <rect x="20" y="19" width="4" height="4" rx="1" fill="#38BDF8" />
        <rect x="16" y="24" width="5" height="3" rx="1" fill="#FDE68A" />
        <defs>
          <linearGradient id="ascLogoGrad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F46E5" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm font-bold tracking-tight text-text-primary sm:text-base">
            Amrita Sai <span className="text-brand-indigo">CodeQuest</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-text-muted">
            Digital Coding Academy
          </span>
        </div>
      )}
    </div>
  );
}

export function StudentPixelAvatar({
  seed = 'pixel-cadet',
  name = 'Student',
  size = 40,
}: {
  seed?: string;
  name?: string;
  size?: number;
}) {
  const preset = AVATAR_SEEDS.find((a) => a.id === seed) ?? AVATAR_SEEDS[0];
  const initial = (name.trim()[0] || 'S').toUpperCase();

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${preset.color}, #312e81)`,
      }}
      className="relative inline-flex shrink-0 items-center justify-center rounded-xl border border-white/20 font-mono font-bold text-white shadow-sm"
      aria-label={`${name} avatar`}
    >
      <span style={{ fontSize: Math.max(13, Math.round(size * 0.42)) }}>{initial}</span>
      <span
        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-sm border border-bg-primary bg-emerald-400"
        aria-hidden="true"
      />
    </div>
  );
}
