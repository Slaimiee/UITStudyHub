import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      manifest: {
        name: "UITStudyHub · Sổ tay cá nhân",
        short_name: "UITStudyHub",
        description: "Sổ tay, tài liệu, ôn tập và thi thử ngoại tuyến",
        lang: "vi",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#2455bc",
        background_color: "#f6f7fa",
        icons: [192, 512].map((n) => ({
          src: "/book-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      injectRegister: "script",
      workbox: {
        clientsClaim: true,
        globPatterns: ["**/*.{js,mjs,css,html,svg,woff2,png,webmanifest}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
