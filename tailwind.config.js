/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', '"JetBrains Mono"', 'monospace'],
      },
      colors: {
        rp: {
          bg: '#FAF8F5',
          surface: '#FFFFFF',
          raised: '#F5F2EC',
          border: '#E7E5E4',
          ink: {
            primary: '#18181B',
            secondary: '#57534E',
            muted: '#78716C',
          },
          indigo: {
            DEFAULT: '#3730A3',
            hover: '#4338CA',
            tint: '#EEF2FF',
          },
          crimson: {
            DEFAULT: '#BE123C',
            bg: '#FFF1F2',
          },
          forest: {
            DEFAULT: '#15803D',
            bg: '#F0FDF4',
          },
        },
      },
      transitionTimingFunction: {
        ledger: 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
};
