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
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        panel: "4px",
      },
    },
  },
  plugins: [],
};

export default config;
