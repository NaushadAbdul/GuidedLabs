'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Award } from 'lucide-react';

export function BadgeImage({
  slug,
  title,
  unlocked = true,
  size = 'md',
}: {
  slug: string;
  title: string;
  unlocked?: boolean;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'sm' ? 'h-12 w-12' : 'h-20 w-20';
  const sizes = size === 'sm' ? '48px' : '80px';

  if (failed) {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-2xl border border-amber-500/35 bg-bg-elevated ${
          unlocked ? 'opacity-100' : 'opacity-50 grayscale'
        }`}
      >
        <Award className="h-7 w-7 text-amber-400" />
      </div>
    );
  }

  return (
    <div
      className={`relative ${dim} shrink-0 overflow-hidden rounded-2xl border transition ${
        unlocked
          ? 'border-amber-400/50 bg-[#070b14] shadow-[0_0_20px_rgba(245,158,11,0.22)]'
          : 'border-border-subtle bg-[#070b14] opacity-55 grayscale'
      }`}
    >
      <Image
        src={`/badges/${slug}.webp`}
        alt={`${title} badge artwork`}
        fill
        sizes={sizes}
        loading="lazy"
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}
