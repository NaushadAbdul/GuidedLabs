'use client';

import React from 'react';
import { useTheme } from '@/components/shared/theme/ThemeProvider';
import { MoltenMetal } from '@/components/shared/ui/MoltenMetal';
import { useDeviceDpi } from '@/lib/ui/dpi';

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
  const { shaderDpr } = useDeviceDpi();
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

      {/* Interactive WebGL2 MoltenMetal Flow (adaptive DPI via dpi framework) */}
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
          dpr={shaderDpr}
          mouseInteraction
          flareOnClick
        />
      </div>
    </>
  );
}
