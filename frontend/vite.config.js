import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward /api requests to the Flask server during development
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});