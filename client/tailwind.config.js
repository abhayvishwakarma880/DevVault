/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        md: '820px',
      },
      colors: {
        paper: '#EAEEEC',
        panel: '#F8FAF9',
        ink: '#17262B',
        muted: '#5B6D72',
        line: '#C7D1CE',
        brass: '#8F6414',
        'brass-soft': '#E9DDBF',
        danger: '#A3322B',
        ok: '#2C6A4C',
        rail: '#17262B',
      },
      fontFamily: {
        sans: ['Schibsted Grotesk', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        'water-flow': {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        'water-flow-reverse': {
          from: { transform: 'translateX(-50%)' },
          to: { transform: 'translateX(0)' },
        },
        'water-level': {
          '0%, 100%': { height: '42%' },
          '50%': { height: '62%' },
        },
        'auth-panel-enter': {
          from: { opacity: '0', filter: 'blur(4px)', transform: 'translateX(18px) scale(0.99)' },
          to: { opacity: '1', filter: 'blur(0)', transform: 'translateX(0) scale(1)' },
        },
      },
      animation: {
        'water-flow': 'water-flow 2.4s linear infinite',
        'water-flow-reverse': 'water-flow-reverse 3.2s linear infinite',
        'water-level': 'water-level 2.6s ease-in-out infinite',
        'auth-panel-enter': 'auth-panel-enter 600ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
};
