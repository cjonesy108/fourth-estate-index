import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-garamond)", "EB Garamond", "Georgia", "serif"],
        serif: ["var(--font-garamond)", "EB Garamond", "Georgia", "serif"],
        sans: ["var(--font-open)", "Open Sans", "Arial", "sans-serif"],
      },
      maxWidth: {
        page: "70rem",
      },
    },
  },
  plugins: [],
};

export default config;
