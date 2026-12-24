/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2744',
          light: '#1B314F',
          dark: '#0A1A2E',
          tint: '#D4E3FF',
        },
        teal: {
          DEFAULT: '#006A61',
          accent: '#0D9488',
          soft: '#CCFBF1',
          container: '#86F2E4',
          dark: '#003732',
        },
        surface: {
          DEFAULT: '#FAF9FC',
          low: '#F5F3F6',
          container: '#EFEDF0',
          high: '#E9E7EA',
          card: '#FFFFFF',
          line: '#E2E4EA',
        },
        ink: {
          DEFAULT: '#1B1C1E',
          muted: '#44474D',
          soft: '#74777E',
        },
      },
      fontFamily: {
        display: ['"Alatsi"', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'monospace'],
      },
      maxWidth: {
        market: '1360px',
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(15, 39, 68, 0.06), 0 1px 3px rgba(15, 39, 68, 0.04)',
        'card-hover': '0 14px 32px -8px rgba(15, 39, 68, 0.14), 0 4px 10px -2px rgba(13, 148, 136, 0.08)',
        nav: '0 4px 20px -4px rgba(15, 39, 68, 0.16)',
      },
    },
  },
  plugins: [],
}
