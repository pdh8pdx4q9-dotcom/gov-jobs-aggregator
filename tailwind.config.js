/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        thai: {
          blue: '#003f87',
          red: '#a51931',
          gold: '#f5a623',
        },
        'thai-gold': '#f5a623',
      }
    },
  },
  plugins: [],
}

