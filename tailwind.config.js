/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#2B1505", soft: "#5E4632" },
        honey: { DEFAULT: "#F9BE3B", deep: "#A8480C" },
        milk: "#FFF5DF",
      },
      fontFamily: {
        display: ["Lalezar", "Lalezar Fallback", "Arial Black", "sans-serif"],
        sans: ["Readex Pro", "Readex Fallback", "system-ui", "sans-serif"],
      },
      borderRadius: { tile: "1.75rem" },
      transitionTimingFunction: { out: "cubic-bezier(.22,1,.36,1)" },
    },
  },
  plugins: [],
};
