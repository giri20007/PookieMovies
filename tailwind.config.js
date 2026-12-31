/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f7dce6",
        paper: "#f7dce6",
        card: "#fffafc",
        ink: "#1b0a12",
        hot: "#ff4d7c",
        "ink-muted": "rgba(27, 10, 18, 0.62)",
        surface: "#fffafc",
        "surface-raised": "#fcebf1",
        "surface-border": "rgba(27, 10, 18, 0.16)",
        brand: {
          50: "#fff0f4",
          100: "#f7dce6",
          500: "#ff4d7c",
          600: "#e63968",
          700: "#1b0a12",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        grab: "0 2px 5px rgba(40, 14, 28, 0.14), 0 12px 24px rgba(40, 14, 28, 0.14)",
        "grab-lg": "0 4px 10px rgba(40, 14, 28, 0.16), 0 20px 40px rgba(40, 14, 28, 0.18)",
        "grab-hard": "0 4px 0 #1b0a12",
        "grab-hot": "0 4px 0 #1b0a12, 0 12px 24px rgba(255, 77, 124, 0.25)",
      },
    },
  },
  plugins: [],
};
