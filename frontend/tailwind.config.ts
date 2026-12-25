import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        space: "#080B18",
        navy: "#11172B",
        panel: "#191D38",
        violet: "#9166F5",
        lavender: "#B28AFF",
        cyan: "#65DDF5",
        primary: "#E6E9FF",
        muted: "#8992B5",
      },
      backgroundColor: {
        "panel-glass": "rgba(25, 29, 56, 0.78)",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        badge: "2px",
        control: "3px",
        panel: "4px",
        hud: "6px",
      },
      boxShadow: {
        "hud-cyan": "0 0 0 1px rgba(101, 221, 245, 0.14), inset 0 0 20px rgba(101, 221, 245, 0.04)",
        "hud-violet": "0 0 0 1px rgba(145, 102, 245, 0.2), inset 0 0 20px rgba(145, 102, 245, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
