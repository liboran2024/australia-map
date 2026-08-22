/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          DEFAULT: '#1a365d',
          light: '#2c5282',
        },
        land: {
          DEFAULT: '#d69e2e',
          light: '#ecc94b',
        },
        vegetation: {
          DEFAULT: '#276749',
          light: '#38a169',
        },
        interactive: {
          DEFAULT: '#ed8936',
          hover: '#dd6b20',
        },
        alert: {
          DEFAULT: '#c53030',
        },
      },
      fontFamily: {
        display: ['Montserrat', 'sans-serif'],
        body: ['Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
