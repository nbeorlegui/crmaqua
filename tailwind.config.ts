import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        aqua: {
          50:  '#f0f7ff',
          100: '#e1efff',
          200: '#b9dbff',
          300: '#8ec6ff',
          400: '#5ab0ff',
          500: '#2b9aff',
          600: '#147be6',  // <- sidebar
          700: '#0d61b8',
          800: '#0a4a8a',
          900: '#083a6d',
        },
        tangerine: {
          500: '#f97316',
          600: '#ea580c',
        },
      },
    },
  },
  plugins: [],
};
export default config;
