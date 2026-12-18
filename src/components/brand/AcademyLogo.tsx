import React from 'react';
import Image from 'next/image';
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
      <Image
        src="/images/asist-crest.png"
        alt="ASIST college emblem"
        width={size}
        height={size}
        className="shrink-0 object-contain"
        priority
      />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm font-bold tracking-tight text-text-primary sm:text-base">
            ASIST
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-text-muted">
            Guided labs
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
