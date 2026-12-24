/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hind Siliguri"', '"Noto Sans Bengali"', 'system-ui', '-apple-system', 'sans-serif']
      },
      colors: {
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          500: '#38bdf8',
          600: '#0ea5e9',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a'
        },
        river: {
          950: '#181c26',
          900: '#1f2532',
          800: '#293040',
          700: '#353d50'
        }
      }
    }
  },
  plugins: []
};
