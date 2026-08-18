import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: {
          950: "#08090b",
          900: "#0c0e11",
          850: "#101318",
          800: "#151922",
          700: "#1c212c",
          600: "#262d3a",
          500: "#333d4d",
        },
        mist: {
          400: "#8b93a3",
          300: "#a7aebc",
          200: "#c7ccd6",
          100: "#e7e9ee",
        },
        ember: {
          500: "#c98a4b",
          400: "#d9a466",
        },
        signal: {
          500: "#6f8fb0",
          400: "#8fabc7",
        },
        moss: {
          500: "#7c9a7e",
        },
        rose: {
          500: "#b9707d",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(0,0,0,0.4), 0 8px 24px -8px rgba(0,0,0,0.5)",
        glow: "0 0 0 1px rgba(217,164,102,0.15), 0 0 24px -4px rgba(217,164,102,0.25)",
      },
      keyframes: {
        drift: {
          "0%, 100%": { transform: "translate(0,0)" },
          "50%": { transform: "translate(2px,-3px)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        pulseLine: {
          "0%,100%": { opacity: "0.35" },
          "50%": { opacity: "0.8" },
        },
      },
      animation: {
        drift: "drift 8s ease-in-out infinite",
        fadeIn: "fadeIn 0.4s ease-out",
        pulseLine: "pulseLine 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
