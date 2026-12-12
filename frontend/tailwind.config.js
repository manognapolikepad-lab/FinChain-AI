/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#F6F3EA',
        foreground: '#132420',
        primary: {
          DEFAULT: '#7c3aed',
          foreground: '#f8fafc',
        },
        secondary: {
          DEFAULT: '#1d4ed8',
          foreground: '#eff6ff',
        },
        muted: {
          DEFAULT: '#1e293b',
          foreground: '#cbd5e1',
        },
        accent: {
          DEFAULT: '#1d4ed8',
          foreground: '#eff6ff',
        },
        destructive: {
          DEFAULT: '#ef4444',
          foreground: '#fef2f2',
        },
        border: '#DAD2BE',
        input: '#DAD2BE',
        ring: '#B8912F',
        base: {
          bg: '#F6F3EA',
          panel: '#FCFAF4',
          card: '#FCFAF4',
          border: '#DAD2BE',
        },
        brand: {
          teal: '#0E4B41',
          green: '#28705C',
          red: '#A8432B',
          blue: '#416F79',
          gold: '#B8912F',
          purple: '#765E76',
          cyan: '#46847B',
          pink: '#A65A69',
          gray: '#7A7F72',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(19,36,32,0.06), 0 8px 24px rgba(19,36,32,0.05)',
      },
    },
  },
  plugins: [],
};
