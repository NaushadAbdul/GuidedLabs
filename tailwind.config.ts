import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          elevated: 'var(--bg-elevated)',
          subtle: 'var(--bg-subtle)',
        },
        text: {
          primary: 'var(--text-primary)',
          heading: 'var(--text-heading)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          nav: 'var(--text-nav)',
          code: 'var(--text-code)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        academic: {
          green: '#123B2A',
          deep: '#0D2E21',
          secondary: '#285640',
          tint: '#EAF2EC',
          bg: '#F5F7F5',
          card: '#FFFFFF',
          border: '#DCE4DE',
          gold: '#B68A45',
          success: '#287D46',
          warning: '#9A6700',
          error: '#B42318',
          info: '#245FA6',
          focus: '#1769AA',
        },
        brand: {
          indigo: '#123B2A',
          violet: '#285640',
          cyan: '#245FA6',
          emerald: '#287D46',
          amber: '#9A6700',
          rose: '#B42318',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 2px 10px -2px rgba(18, 59, 42, 0.18)',
        card: '0 4px 16px -6px rgba(13, 46, 33, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
