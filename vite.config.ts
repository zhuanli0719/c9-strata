import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/d3-") || id.includes("/victory-vendor/"))
            return "geometry";
          if (id.includes("recharts")) return "charts";
        },
      },
    },
  },
});
