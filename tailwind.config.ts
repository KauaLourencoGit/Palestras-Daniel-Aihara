import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          bg: "var(--color-bg)",
          surface: "var(--color-surface)",
          alt: "var(--color-surface-alt)",
          border: "var(--color-border)",
        },
        ink: {
          DEFAULT: "var(--color-text)",
          muted: "var(--color-text-muted)",
        },
        pine: {
          DEFAULT: "var(--color-accent)",
          dark: "var(--color-accent-dark)",
          subtle: "var(--color-accent-subtle)",
        },
        stamp: {
          DEFAULT: "var(--color-stamp)",
          subtle: "var(--color-stamp-subtle)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
