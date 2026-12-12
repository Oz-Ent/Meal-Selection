import { defineConfig, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import vitePluginSvgr from "vite-plugin-svgr";
import { VitePWA } from "vite-plugin-pwa";

// The browser sees proxied calls as same-origin, so the backend's CORS check isn't needed.
// Dropping Origin stops it rejecting tunnel hosts (e.g. ngrok) it doesn't know about.
const dropOrigin: ProxyOptions["configure"] = (proxy) => {
  proxy.on("proxyReq", (proxyReq) => proxyReq.removeHeader("origin"));
};

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ['VITE_', 'PUSH_CONFIG_'],
  server: {
    // Bind all interfaces so both IPv4 (127.0.0.1) and localhost reach the dev server in CI/local runs
    host: true,
    port: 5173,
    strictPort: true,
    // Let ngrok tunnels reach the dev server for testing on a phone
    allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.dev", ".ngrok.io"],
    // Mirror the vercel.json rewrites so /api/* works in local dev too
    proxy: {
      "/api/core": {
        target: "https://meal-app-core.vercel.app",
        changeOrigin: true,
        cookieDomainRewrite: "",
        configure: dropOrigin,
        rewrite: (path) => path.replace(/^\/api\/core/, ""),
      },
      "/api/dev-core": {
        target: "https://meal-app-core-dev.vercel.app",
        changeOrigin: true,
        cookieDomainRewrite: "",
        configure: dropOrigin,
        rewrite: (path) => path.replace(/^\/api\/dev-core/, ""),
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      devOptions: {
        enabled: true,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,gif,webp,woff2,woff,ttf,eot,otf}'],
        cleanupOutdatedCaches: true,
        importScripts: ['/push-sw.js'],
      },
      manifestFilename: 'manifest.json',
      manifest: {
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'Meal Selection',
        short_name: 'Edziban',
        description: 'Meal Selection & Daily Operations',
        theme_color: '#00633d',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: '/AppIcon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/AppIcon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/AppIcon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
    vitePluginSvgr(),
    react(),
    tailwindcss()
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (!normalizedId.includes('node_modules')) return undefined;

          if (
            normalizedId.includes('/node_modules/react/') ||
            normalizedId.includes('/node_modules/react-dom/') ||
            normalizedId.includes('/node_modules/scheduler/') ||
            normalizedId.includes('/node_modules/react-router') ||
            normalizedId.includes('/node_modules/@remix-run/')
          ) {
            return 'react-vendor';
          }
          if (
            normalizedId.includes('/node_modules/@mui/x-charts') ||
            normalizedId.includes('/node_modules/@mui/x-internals') ||
            normalizedId.includes('/node_modules/d3-') ||
            normalizedId.includes('/node_modules/internmap/') ||
            normalizedId.includes('/node_modules/robust-predicates/') ||
            normalizedId.includes('/node_modules/delaunator/')
          ) {
            return 'mui-charts';
          }
          if (
            normalizedId.includes('/node_modules/@mui/') ||
            normalizedId.includes('/node_modules/@emotion/') ||
            normalizedId.includes('/node_modules/@popperjs/')
          ) {
            return 'mui-core';
          }
          if (normalizedId.includes('/node_modules/jspdf-autotable')) {
            return 'pdf-autotable';
          }
          if (
            normalizedId.includes('/node_modules/canvg/') ||
            normalizedId.includes('/node_modules/svg-pathdata/') ||
            normalizedId.includes('/node_modules/rgbcolor/') ||
            normalizedId.includes('/node_modules/stackblur-canvas/')
          ) {
            return 'canvg-vendor';
          }
          if (
            normalizedId.includes('/node_modules/jspdf') ||
            normalizedId.includes('/node_modules/fflate/') ||
            normalizedId.includes('/node_modules/fast-png/') ||
            normalizedId.includes('/node_modules/iobuffer/')
          ) {
            return 'pdf-vendor';
          }
          if (normalizedId.includes('/node_modules/swiper/')) {
            return 'swiper-vendor';
          }
          if (
            normalizedId.includes('/node_modules/@tanstack/') ||
            normalizedId.includes('/node_modules/axios/')
          ) {
            return 'query-vendor';
          }
          if (normalizedId.includes('/node_modules/lucide-react/')) {
            return 'icons-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
