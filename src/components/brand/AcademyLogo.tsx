import React from 'react';
import { AVATAR_SEEDS } from '@/lib/constants/academy';

/**
 * Original geometric Amrita Sai Coding & Technology Learning emblem.
 * Avoids unverified institutional seals while preserving clear academic identity.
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
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="9"
          fill={inverted ? '#EAF2EC' : '#123B2A'}
        />
        <rect
          x="4.5"
          y="4.5"
          width="31"
          height="31"
          rx="7"
          stroke="#B68A45"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <path
          d="M15 15L10.5 20L15 25"
          stroke={inverted ? '#123B2A' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25 15L29.5 20L25 25"
          stroke={inverted ? '#123B2A' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 13L18 27"
          stroke="#B68A45"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span
            className={`font-display text-base font-bold tracking-tight sm:text-lg ${
              inverted ? 'text-white' : 'text-[#123B2A]'
            }`}
          >
            Amrita Sai
          </span>
          <span
            className={`text-[11px] font-medium tracking-wide ${
              inverted ? 'text-[#EAF2EC]/80' : 'text-[#5D6B63]'
            }`}
          >
            Coding &amp; Technology Learning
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
      className="relative inline-flex shrink-0 items-center justify-center rounded-lg border border-[#DCE4DE] font-mono font-bold text-white"
      aria-label={`${name} avatar`}
    >
      <span style={{ fontSize: Math.max(13, Math.round(size * 0.42)) }}>{initial}</span>
    </div>
  );
}
