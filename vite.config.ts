import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/open-language-kit/" : "/",
  server: { host: "127.0.0.1", port: 5174 },
  test: { environment: "node" },
});
