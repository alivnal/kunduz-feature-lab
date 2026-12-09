// © 2026 Ali Unal, https://github.com/alivnal
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { labStore } from "./server/plugin.ts";

// The store's folder: `data/` by default; `LAB_DATA=<folder>` gives a second server its own store (a test server beside
// the one a phone is using), e.g. `$env:LAB_DATA='data-test'; npx vite --port 5190 --strictPort`.
const dataDir = process.env.LAB_DATA ? resolve(process.env.LAB_DATA) : fileURLToPath(new URL("./data", import.meta.url));

export default defineConfig({
  plugins: [react(), labStore({ dataDir })],
  server: {
    host: true,
    port: 5180,
    // The store writes data/ on every change, and QA and Remotion write qa/out/ and out/: watching them would reload every
    // open device.
    watch: { ignored: ["**/data/**", "**/data-*/**", `${dataDir.replace(/\\/g, "/")}/**`, "**/qa/out/**", "**/out/**"] },
  },
  preview: { host: true, port: 5181 },
  // The app's one page: tools/sprites/sprites-peek.html is the sprite render page (the kit's three.js, served by
  // tools/sprites/sprite-render.cjs), not part of the app, and would stop Vite's dependency pre-bundling.
  optimizeDeps: { entries: ["index.html"] },
});
