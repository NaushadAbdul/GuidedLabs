import React from 'react';
import type { CourseDefinition } from '@/types/database';

const CATEGORY_THEMES: Record<
  CourseDefinition['category'],
  { from: string; to: string; accent: string; badge: string }
> = {
  'Programming Fundamentals': {
    from: '#2D6BA3',
    to: '#215382',
    accent: '#E1E5AC',
    badge: 'PROGRAMMING',
  },
  'Web Development': {
    from: '#164234',
    to: '#215382',
    accent: '#245FA6',
    badge: 'WEB SYSTEMS',
  },
  'Databases & Developer Tools': {
    from: '#1B4332',
    to: '#215382',
    accent: '#2D6BA3',
    badge: 'DATABASES',
  },
  'Data Science & Machine Learning': {
    from: '#1F3A32',
    to: '#2D6BA3',
    accent: '#E1E5AC',
    badge: 'DATA SCIENCE',
  },
  'Generative AI & AI Engineering': {
    from: '#17372B',
    to: '#215382',
    accent: '#DBE3E9',
    badge: 'AI SYSTEMS',
  },
  'Advanced & Career Tracks': {
    from: '#213B30',
    to: '#2D6BA3',
    accent: '#E1E5AC',
    badge: 'ADVANCED',
  },
};

export function CourseArtwork({
  category,
  title,
  language,
  compact = false,
}: {
  category: CourseDefinition['category'];
  title: string;
  language: string;
  compact?: boolean;
}) {
  const theme = CATEGORY_THEMES[category];
  const uid = title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'course';

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border-subtle ${
        compact ? 'h-28' : 'h-40 sm:h-44'
      }`}
    >
      <svg
        viewBox="0 0 600 180"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`${title} course illustration`}
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.from} />
            <stop offset="100%" stopColor={theme.to} />
          </linearGradient>
          <pattern id={`grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.12)" />
          </pattern>
        </defs>

        <rect width="600" height="180" fill={`url(#bg-${uid})`} />
        <rect width="600" height="180" fill={`url(#grid-${uid})`} />

        {/* Decorative Category-Specific Illustration */}
        {category === 'Programming Fundamentals' && (
          <g transform="translate(390, 22)" opacity="0.9">
            <rect x="0" y="0" width="175" height="132" rx="12" fill="rgba(15,23,42,0.85)" stroke={theme.accent} strokeWidth="1.5" />
            <circle cx="16" cy="16" r="4" fill="#f43f5e" />
            <circle cx="30" cy="16" r="4" fill="#f59e0b" />
            <circle cx="44" cy="16" r="4" fill="#10b981" />
            <rect x="16" y="34" width="84" height="8" rx="4" fill={theme.accent} />
            <rect x="16" y="52" width="130" height="7" rx="3.5" fill="rgba(226,232,240,0.5)" />
            <rect x="28" y="68" width="110" height="7" rx="3.5" fill="rgba(56,189,248,0.65)" />
            <rect x="16" y="86" width="90" height="7" rx="3.5" fill="rgba(16,185,129,0.7)" />
            <rect x="16" y="106" width="54" height="12" rx="6" fill={theme.accent} opacity="0.35" />
          </g>
        )}

        {category === 'Web Development' && (
          <g transform="translate(385, 22)" opacity="0.92">
            <rect x="0" y="0" width="182" height="132" rx="12" fill="rgba(15,23,42,0.85)" stroke={theme.accent} strokeWidth="1.5" />
            <rect x="0" y="0" width="182" height="24" rx="12" fill="rgba(34,211,238,0.16)" />
            <rect x="14" y="36" width="154" height="26" rx="6" fill="rgba(34,211,238,0.22)" />
            <rect x="14" y="72" width="72" height="44" rx="6" fill="rgba(99,102,241,0.28)" />
            <rect x="96" y="72" width="72" height="44" rx="6" fill="rgba(16,185,129,0.24)" />
          </g>
        )}

        {category === 'Databases & Developer Tools' && (
          <g transform="translate(415, 26)" opacity="0.9">
            <ellipse cx="70" cy="20" rx="58" ry="14" fill="rgba(16,185,129,0.25)" stroke={theme.accent} strokeWidth="1.6" />
            <path d="M12 20 v36 c0 8 26 14 58 14 s58 -6 58 -14 v-36" fill="rgba(15,23,42,0.75)" stroke={theme.accent} strokeWidth="1.6" />
            <path d="M12 56 v38 c0 8 26 14 58 14 s58 -6 58 -14 v-38" fill="rgba(15,23,42,0.85)" stroke={theme.accent} strokeWidth="1.6" />
            <ellipse cx="70" cy="56" rx="58" ry="12" fill="none" stroke={theme.accent} strokeWidth="1.2" opacity="0.6" />
          </g>
        )}

        {category === 'Data Science & Machine Learning' && (
          <g transform="translate(385, 26)" opacity="0.92">
            <rect x="0" y="0" width="182" height="126" rx="12" fill="rgba(15,23,42,0.85)" stroke={theme.accent} strokeWidth="1.5" />
            <rect x="22" y="72" width="22" height="38" rx="4" fill="#fbbf24" opacity="0.7" />
            <rect x="54" y="50" width="22" height="60" rx="4" fill="#fbbf24" opacity="0.85" />
            <rect x="86" y="34" width="22" height="76" rx="4" fill="#f59e0b" />
            <rect x="118" y="60" width="22" height="50" rx="4" fill="#38bdf8" opacity="0.8" />
            <polyline points="20,86 64,54 98,32 146,44" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="98" cy="32" r="4.5" fill="#10b981" />
          </g>
        )}

        {category === 'Generative AI & AI Engineering' && (
          <g transform="translate(390, 22)" opacity="0.92">
            <circle cx="42" cy="40" r="10" fill={theme.accent} />
            <circle cx="42" cy="96" r="10" fill={theme.accent} />
            <circle cx="100" cy="24" r="10" fill="#38bdf8" />
            <circle cx="100" cy="68" r="11" fill="#f472b6" />
            <circle cx="100" cy="112" r="10" fill="#38bdf8" />
            <circle cx="158" cy="68" r="13" fill="#34d399" />
            <g stroke="rgba(255,255,255,0.45)" strokeWidth="1.6">
              <line x1="52" y1="40" x2="90" y2="24" />
              <line x1="52" y1="40" x2="90" y2="68" />
              <line x1="52" y1="96" x2="90" y2="68" />
              <line x1="52" y1="96" x2="90" y2="112" />
              <line x1="110" y1="24" x2="145" y2="68" />
              <line x1="111" y1="68" x2="145" y2="68" />
              <line x1="110" y1="112" x2="145" y2="68" />
            </g>
          </g>
        )}

        {category === 'Advanced & Career Tracks' && (
          <g transform="translate(410, 22)" opacity="0.92">
            <path d="M72 8 L130 30 V72 C130 104 102 124 72 134 C42 124 14 104 14 72 V30 Z" fill="rgba(15,23,42,0.85)" stroke={theme.accent} strokeWidth="2" />
            <polyline points="48,70 65,87 98,52" fill="none" stroke="#34d399" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* Left Course Badge & Language Tag */}
        <g transform="translate(24, 24)">
          <rect x="0" y="0" width="102" height="24" rx="12" fill="rgba(255,255,255,0.12)" />
          <text x="51" y="15.5" textAnchor="middle" fontSize="10" fontWeight="700" fill={theme.accent} fontFamily="monospace">
            {theme.badge}
          </text>
          <text x="0" y="58" fontSize="22" fontWeight="700" fill="#f8fafc" fontFamily="sans-serif">
            {title.length > 26 ? `${title.slice(0, 24)}…` : title}
          </text>
          <rect x="0" y="78" width="84" height="24" rx="6" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.2)" />
          <text x="42" y="94" textAnchor="middle" fontSize="11" fontWeight="600" fill="#e2e8f0" fontFamily="monospace">
            {language.toUpperCase()}
          </text>
        </g>
      </svg>
    </div>
  );
}
