import React from 'react';
import Image from 'next/image';
import { AVATAR_SEEDS } from '@/lib/constants/academy';

/**
 * Amrita Sai Guided Labs brand header & emblem mark.
 */
export function AcademyLogo({
  size = 36,
  showWordmark = true,
  inverted = false,
}: {
  size?: number;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <Image
        src="/images/asist-crest.webp"
        alt="Amrita Sai logo"
        width={size}
        height={size}
        className="shrink-0 object-contain"
      />

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span
            className={`font-display text-base font-bold tracking-tight sm:text-lg ${
              inverted ? 'text-white' : 'text-[#0D2558]'
            }`}
          >
            Amrita Sai
          </span>
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              inverted ? 'text-[#DBE3E9]/80' : 'text-[#334E68]'
            }`}
          >
            GUIDED LABS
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
        backgroundColor: preset.color,
      }}
      className="relative inline-flex shrink-0 items-center justify-center rounded-lg border border-[#DBE3E9] font-mono font-bold text-white"
      aria-label={`${name} avatar`}
    >
      <span style={{ fontSize: Math.max(13, Math.round(size * 0.42)) }}>{initial}</span>
    </div>
  );
}
