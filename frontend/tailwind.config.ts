import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Monochrome brand ramp: light greys for tints (50–200), mid greys
        // (300–500), near-black for buttons/links/CTAs (600–900).
        brand: {
          50: '#f5f5f5',
          100: '#e9e9e9',
          200: '#d6d6d6',
          300: '#b8b8b8',
          400: '#8f8f8f',
          500: '#6b6b6b',
          600: '#262626',
          700: '#171717',
          800: '#0d0d0d',
          900: '#050505',
        },
        ink: {
          DEFAULT: '#1a1a2e',
          soft: '#4b5563',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
