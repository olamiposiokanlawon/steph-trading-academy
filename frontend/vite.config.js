import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, /api and /media are proxied to Django so cookies are same-origin (no CORS headaches).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:8000", "/media": "http://localhost:8000" } },
});
