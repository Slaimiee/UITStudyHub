import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { VitePWA } from "vite-plugin-pwa";
import { loadRenderHeaders } from "./renderHeaders.ts";
import { checkPublicEnv } from "./publicEnv.ts";
const web = defineConfig({
  plugins: [
    {
      name: "public-env-guard",
      configResolved(config) {
        checkPublicEnv(config.env);
      },
    },
    {
      name: "preview-render-headers",
      configurePreviewServer(server) {
        const headers = loadRenderHeaders();
        server.middlewares.use((req, res, next) => {
          for (const rule of headers(req.url ?? "/"))
            res.setHeader(rule.name, rule.value);
          // Vite's HTML fallback overwrites the no-store rule with no-cache.
          if (
            (req.method === "GET" || req.method === "HEAD") &&
            /^\/(index\.html)?(\?|$)/.test(req.url ?? "")
          ) {
            const { root, build } = server.config;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(readFileSync(resolve(root, build.outDir, "index.html")));
            return;
          }
          next();
        });
      },
    },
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

// The installed app serves its own assets. Keep web credentials, service
// workers and Render preview middleware out of the local build.
export default defineConfig(({ mode }) =>
  mode === "desktop"
    ? {
        plugins: [react()],
        envDir: false,
        envPrefix: [],
        build: { outDir: "dist-desktop" },
      }
    : web,
);
