import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 720,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("preload-helper") || id.startsWith("\0")) {
            return "react-vendor";
          }
          if (!id.includes("node_modules")) return undefined;
          if (
            id.includes("/react/") ||
            id.includes("\\react\\") ||
            id.includes("/react-dom/") ||
            id.includes("\\react-dom\\") ||
            id.includes("/scheduler/") ||
            id.includes("\\scheduler\\") ||
            id.includes("/react-router") ||
            id.includes("\\react-router") ||
            id.includes("/@remix-run/") ||
            id.includes("\\@remix-run\\")
          ) {
            return "react-vendor";
          }
          if (
            id.includes("/three-stdlib/") ||
            id.includes("\\three-stdlib\\") ||
            id.includes("/@react-three/drei/") ||
            id.includes("\\@react-three\\drei\\") ||
            id.includes("/@react-three/fiber/") ||
            id.includes("\\@react-three\\fiber\\")
          ) {
            return "r3f-drei";
          }
          if (id.includes("/three/") || id.includes("\\three\\")) {
            return "three-core";
          }
          return undefined;
        },
      },
    },
  },
});
