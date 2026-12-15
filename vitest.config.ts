import { defineConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)), "@shared": fileURLToPath(new URL("./shared", import.meta.url)) } },
  test: {
    testTimeout: 30_000,
    include: ["tests/**/*.test.{ts,tsx}"],
    exclude: process.env.RUN_EAS_REMOTE_TEST === "1" ? [] : ["tests/eas-auth.test.ts"],
    setupFiles: ["./tests/setup.ts"],
  },
});
