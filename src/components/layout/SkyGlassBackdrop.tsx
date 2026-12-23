'use client';

import React from 'react';
import Image from 'next/image';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MoltenMetal } from '@/components/ui/MoltenMetal';

const LIGHT_BACKDROP_GRADIENT =
  'linear-gradient(135deg, #EBF1FE 0%, #F4F7FE 42%, #EAF3FF 72%, #DCE8FD 100%)';
const DARK_BACKDROP_GRADIENT =
  'linear-gradient(135deg, #091224 0%, #0F172A 48%, #0C1B36 100%)';

const LIGHT_MOLTEN_PRESET = {
  lightMode: true,
  colors: ['#93C5FD', '#38BDF8', '#2563EB'],
  coreColor: '#0D2558',
  brightness: 1.1,
  opacity: 0.42,
};

const DARK_MOLTEN_PRESET = {
  lightMode: false,
  colors: ['#1D4ED8', '#38BDF8'],
  coreColor: '#E0F2FE',
  brightness: 1.25,
  opacity: 0.55,
};

/**
 * Shared portal background combining the CodeQuest sky-blue gradient canvas
 * with an interactive WebGL2 MoltenMetal shader layer.
 */
export function SkyGlassBackdrop() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const preset = isDark ? DARK_MOLTEN_PRESET : LIGHT_MOLTEN_PRESET;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-30"
        style={{
          background: isDark ? DARK_BACKDROP_GRADIENT : LIGHT_BACKDROP_GRADIENT,
        }}
      />

      {/* Interactive WebGL2 MoltenMetal Flow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
        <MoltenMetal
          colors={preset.colors}
          coreColor={preset.coreColor}
          backgroundColor="transparent"
          lightMode={preset.lightMode}
          speed={0.28}
          scale={3.6}
          detail={3}
          glow={1.4}
          thickness={1}
          haze={0.65}
          brightness={preset.brightness}
          opacity={preset.opacity}
          mouseInteraction
          flareOnClick
        />
      </div>

      {/* Subtle Masked Lower Campus Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[44vh] overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 40%, black 75%, black 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 40%, black 75%, black 100%)',
        }}
      >
        <Image
          src="/images/campus-building.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.03] select-none object-cover object-center opacity-15 blur-[2px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(12,27,54,0.6) 65%, rgba(9,18,36,0.9) 100%)'
              : 'linear-gradient(180deg, rgba(241,245,253,0.68) 0%, rgba(232,240,254,0.52) 65%, rgba(220,232,253,0.82) 100%)',
          }}
        />
      </div>
    </>
  );
}
