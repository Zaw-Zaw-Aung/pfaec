/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#0F766E',
          dark: '#14B8A6',
        },
        income: {
          DEFAULT: '#059669',
          muted: '#D1FAE5',
        },
        expense: {
          DEFAULT: '#DC2626',
          muted: '#FEE2E2',
        },
        warning: {
          DEFAULT: '#D97706',
          muted: '#FEF3C7',
        },
      },
    },
  },
  plugins: [],
};
