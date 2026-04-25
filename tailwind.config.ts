import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefbf4",
          100: "#d5f5e0",
          200: "#acebc5",
          300: "#74d89f",
          400: "#3cb879",
          500: "#1f965d",
          600: "#177849",
          700: "#125f3a",
          800: "#114b31",
          900: "#103e2a"
        },
        ink: "#12211a",
        sand: "#f6f1e7",
        coral: "#ef8d6f",
        sky: "#8bc7ff"
      },
      boxShadow: {
        panel: "0 20px 60px rgba(18, 33, 26, 0.12)"
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle at top left, rgba(139,199,255,0.35), transparent 38%), radial-gradient(circle at top right, rgba(31,150,93,0.22), transparent 42%), linear-gradient(180deg, rgba(246,241,231,0.95) 0%, rgba(255,255,255,1) 62%)"
      }
    }
  },
  plugins: []
};

export default config;
