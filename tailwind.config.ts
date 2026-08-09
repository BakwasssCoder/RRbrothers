import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0B0B0C', 800: '#141416', 700: '#1C1C1F', 600: '#26262A', 500: '#33333A' },
        bone: { DEFAULT: '#F5F1E8', 200: '#E8E1D3', 400: '#C9C0AC' },
        brass: { DEFAULT: '#C9A227', 600: '#A8871C', 300: '#E0C765' },
        oxblood: { DEFAULT: '#7A1F1F', 600: '#5C1414' },
        smoke: '#8A8A93',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: { ultra: '0.3em', wideish: '0.16em' },
      boxShadow: {
        panel: '6px 6px 0 0 rgba(0,0,0,0.85)',
        'panel-brass': '5px 5px 0 0 #C9A227',
        glow: '0 0 40px -10px rgba(201,162,39,0.45)',
      },
      backgroundImage: {
        halftone: 'radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1px)',
        grain: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E\")",
      },
      backgroundSize: { halftone: '4px 4px' },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'none' } },
        'slide-in': { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'none' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.16,1,.3,1) both',
        'slide-in': 'slide-in .35s cubic-bezier(.16,1,.3,1) both',
        marquee: 'marquee 32s linear infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
export default config;
