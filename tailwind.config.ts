import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { navy: { 950: "#050d1c", 900: "#0a1a33", 800: "#112a4d", 700: "#1a3a66" }, pitch: { 500: "#1f9d55", 600: "#177a42" }, gold: { 400: "#f0c455", 500: "#e0b13c" } },
    fontFamily: { display: ["var(--font-display)"], body: ["var(--font-body)"] },
  } },
  plugins: [],
} satisfies Config;
