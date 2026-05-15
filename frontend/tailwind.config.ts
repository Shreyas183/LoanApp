/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-outfit)', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'monospace'],
      },
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#dde7ff',
          200: '#c3d2ff',
          300: '#9eb4ff',
          400: '#738bff',
          500: '#4f63f8',
          600: '#3a45ed',
          700: '#2f35d4',
          800: '#2a2dab',
          900: '#272c87',
          950: '#191a52',
        },
        slate: {
          850: '#172033',
          950: '#0a0f1e',
        },
      },
      boxShadow: {
        'glow': '0 0 20px rgba(79, 99, 248, 0.3)',
        'glow-lg': '0 0 40px rgba(79, 99, 248, 0.2)',
      },
    },
  },
  plugins: [],
};
