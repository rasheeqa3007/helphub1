/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#102a43",
        ocean: "#145b72",
        mint: "#21a67a",
        paper: "#f7faf9",
      },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 12px 40px rgba(16, 42, 67, 0.07)" },
    },
  },
  plugins: [],
};
