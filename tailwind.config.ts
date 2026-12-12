import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4F46E5",
        "on-primary": "#FFFFFF",
        accent: "#6366F1",
        "on-accent": "#070709",
        surface: "#09090B",
        "on-surface": "#F4F4F5",
        "surface-container": "#111113",
        "surface-container-high": "#18181B",
        "surface-container-highest": "#27272A",
        "on-surface-variant": "#A1A1AA",
        outline: "#71717A",
        "outline-variant": "#27272A",
        trigger: "#10B981",
        "on-trigger": "#09090B",
        ai: "#8B5CF6",
        "on-ai": "#09090B",
        logic: "#F59E0B",
        "on-logic": "#09090B",
        action: "#0EA5E9",
        "on-action": "#09090B",
        success: "#22C55E",
        "on-success": "#09090B",
        error: "#EF4444",
        "on-error": "#1C1C1C"
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "8px",
        lg: "12px",
        full: "9999px"
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "12px",
        "gutter-lg": "16px",
        "gutter-xl": "24px",
        section: "32px",
        "page-margin": "16px"
      },
      fontFamily: {
        headline: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        title: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
        label: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"]
      },
      fontSize: {
        "headline-md": ["16px", { lineHeight: "24px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "title-md": ["14px", { lineHeight: "20px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "title-sm": ["13px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" }],
        "body-md": ["13px", { lineHeight: "20px", letterSpacing: "0px", fontWeight: "400" }],
        "body-sm": ["12px", { lineHeight: "16px", letterSpacing: "0px", fontWeight: "400" }],
        "label-md": ["12px", { lineHeight: "16px", letterSpacing: "0px", fontWeight: "500" }],
        "label-sm": ["11px", { lineHeight: "14px", letterSpacing: "0.02em", fontWeight: "500" }],
        "mono-sm": ["12px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "400" }],
        "mono-xs": ["11px", { lineHeight: "16px", letterSpacing: "0px", fontWeight: "500" }]
      },
      transitionDuration: {
        "state-change": "100ms",
        "surface-enter": "180ms"
      },
      transitionDelay: {
        "state-change": "0ms",
        "surface-enter": "0ms"
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)"
      }
    }
  },
  plugins: []
};

export default config;
