/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#EAEDED',
        card: '#FFFFFF',
        ink: { DEFAULT: '#0F1111', soft: '#3A4040', mute: '#6B7373' },
        navy: { DEFAULT: '#131921', 700: '#232F3E', 600: '#37475A' },
        sun: '#FF9900',
        line: '#D5D9D9',
        pine: { 50: '#E6F4F6', 100: '#CCE9ED', 500: '#0090A5', 600: '#007185', 700: '#005A68', 800: '#232F3E' },
        marigold: { 100: '#FFF3BF', 400: '#FFD814', 500: '#F7CA00' },
        brick: { 100: '#F8DAD3', 600: '#B83A22' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 1px 0 rgba(28,27,24,.04), 0 12px 28px -14px rgba(28,27,24,.28)',
      },
    },
  },
  plugins: [],
};
