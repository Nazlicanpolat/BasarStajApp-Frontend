// vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5176,                               // şu an frontend’in çalıştığı port
    proxy: {
      "/api": {
        target: "https://localhost:7152",     // senin .NET backend’in portu
        changeOrigin: true,
        secure: false                         // dev SSL sertifikasını kabul et
      }
    }
  }
});
