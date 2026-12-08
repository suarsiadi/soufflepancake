/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#060B19',
        slate: '#0F172A',
        line: '#1E293B',
        amber: '#F59E0B'
      },
      fontFamily: {
        display: ['Barlow Condensed', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'sans-serif']
      }
    }
  },
  plugins: []
};
