import React from 'react';
import type { CourseDefinition } from '@/types/database';

export function CourseArtwork({
  title,
  language,
  compact = false,
}: {
  category: CourseDefinition['category'];
  title: string;
  language: string;
  compact?: boolean;
}) {
  const lang = language.toLowerCase();
  const isC = lang === 'c' || /c programming/i.test(title);
  const isPython = lang === 'python' || /python/i.test(title);

  if (isC) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#DCE8F3] bg-gradient-to-br from-[#F2F8FE] via-[#EBF4FD] to-[#E2EFFB] ${
          compact ? 'h-36' : 'h-44 sm:h-48'
        }`}
        role="img"
        aria-label={`${title} logo illustration`}
      >
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#CCE4F8]/45" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#D9ECFA]/60" />

        {/* Clean Iconic Blue C Hexagon Badge */}
        <svg viewBox="0 0 120 120" className={compact ? 'h-20 w-20 drop-shadow-sm' : 'h-24 w-24 drop-shadow-sm'}>
          <defs>
            <linearGradient id="cHexMain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#65A9E6" />
              <stop offset="100%" stopColor="#2867B2" />
            </linearGradient>
            <linearGradient id="cHexShade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B7FD0" />
              <stop offset="100%" stopColor="#1D5091" />
            </linearGradient>
          </defs>
          <polygon
            points="60,8 106,34 106,86 60,112 14,86 14,34"
            fill="url(#cHexMain)"
          />
          <polygon
            points="60,60 106,34 106,86 60,112"
            fill="url(#cHexShade)"
            opacity="0.45"
          />
          <path
            d="M80 46 A24 24 0 1 0 80 74 L70 67 A12 12 0 1 1 70 53 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
    );
  }

  if (isPython) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#ECEAD9] bg-gradient-to-br from-[#FBF6F3] via-[#FAF8EA] to-[#F4F3DC] ${
          compact ? 'h-36' : 'h-44 sm:h-48'
        }`}
        role="img"
        aria-label={`${title} logo illustration`}
      >
        <div className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-[#F5F2C6]/50" />
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#E3EFFA]/65" />

        {/* Clean Iconic Python Blue & Yellow Emblem */}
        <svg viewBox="0 0 120 120" className={compact ? 'h-20 w-20 drop-shadow-sm' : 'h-24 w-24 drop-shadow-sm'}>
          <defs>
            <linearGradient id="pyBlue" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4B8BBE" />
              <stop offset="100%" stopColor="#2F6699" />
            </linearGradient>
            <linearGradient id="pyYellow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE169" />
              <stop offset="100%" stopColor="#F5C33B" />
            </linearGradient>
          </defs>
          <path
            d="M59.5 14 C38 14 39.5 23.2 39.5 23.2 L39.5 36 L60.5 36 L60.5 40 L31.2 40 C31.2 40 16 38.3 16 59.8 C16 81.2 29.2 80.5 29.2 80.5 L37 80.5 L37 69.5 C37 69.5 36.5 56.5 50 56.5 L71 56.5 C71 56.5 82.8 56.7 82.8 45.2 L82.8 25.5 C82.8 25.5 84.5 14 59.5 14 Z M48 22.5 A4.2 4.2 0 1 1 48 30.9 A4.2 4.2 0 1 1 48 22.5 Z"
            fill="url(#pyBlue)"
          />
          <path
            d="M60.5 106 C82 106 80.5 96.8 80.5 96.8 L80.5 84 L59.5 84 L59.5 80 L88.8 80 C88.8 80 104 81.7 104 60.2 C104 38.8 90.8 39.5 90.8 39.5 L83 39.5 L83 50.5 C83 50.5 83.5 63.5 70 63.5 L49 63.5 C49 63.5 37.2 63.3 37.2 74.8 L37.2 94.5 C37.2 94.5 35.5 106 60.5 106 Z M72 97.5 A4.2 4.2 0 1 1 72 89.1 A4.2 4.2 0 1 1 72 97.5 Z"
            fill="url(#pyYellow)"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#DCE6F0] bg-gradient-to-br from-[#F2F7FC] via-[#EEF4F9] to-[#E6EEF6] ${
        compact ? 'h-36' : 'h-44 sm:h-48'
      }`}
      role="img"
      aria-label={`${title} logo illustration`}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5BA8E2] to-[#3583C6] font-mono text-lg font-bold uppercase text-white shadow-sm">
        {language.slice(0, 3)}
      </div>
    </div>
  );
}
