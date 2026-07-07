/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        mint: {
          50: '#eafcf5',
          100: '#d1f8e8',
          200: '#a3f0d2',
          300: '#78e8bc',
          400: '#5fe9ba',
          500: '#55EDB4',
          600: '#2dd4a0',
          700: '#1ac490',
          800: '#0d9e78',
          900: '#0a6e54',
          950: '#074d3b',
        },
        surface: {
          DEFAULT: '#0a0a0f',
          card: '#111118',
          card2: '#15151f',
          item: '#1a1a26',
          inset: '#0d0d13',
        },
        line: {
          DEFAULT: '#1e1e36',
          strong: '#2a2a44',
        },
        ink: {
          DEFAULT: '#e2e8f0',
          bright: '#f1f5f9',
          muted: '#8888aa',
          faint: '#44445a',
        },
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#38bdf8',
        lime: '#a3e635',
      },
      borderRadius: {
        xs: '8px',
        sm: '10px',
        md: '12px',
        lg: '14px',
        xl: '16px',
        card: '20px',
        pill: '9999px',
      },
      boxShadow: {
        'glow-sm': '0 0 8px rgba(85, 237, 180, 0.3)',
        'glow-md': '0 0 16px rgba(85, 237, 180, 0.35)',
        'glow-lg': '0 0 32px rgba(85, 237, 180, 0.4)',
        elevate: '0 8px 24px rgba(0, 0, 0, 0.4)',
        card: '0 1px 2px rgba(0, 0, 0, 0.3), 0 12px 24px -8px rgba(0, 0, 0, 0.45)',
        'card-hover': '0 2px 4px rgba(0, 0, 0, 0.35), 0 20px 40px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(85, 237, 180, 0.08)',
      },
      fontSize: {
        xs: ['11px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '20px' }],
        base: ['14px', { lineHeight: '22px' }],
        lg: ['16px', { lineHeight: '24px' }],
        xl: ['18px', { lineHeight: '27px' }],
        '2xl': ['24px', { lineHeight: '32px' }],
        '3xl': ['30px', { lineHeight: '38px' }],
      },
    },
  },
  plugins: [],
}

