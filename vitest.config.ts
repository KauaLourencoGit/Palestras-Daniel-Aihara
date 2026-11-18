import { defineConfig } from "vitest/config";
import path from "path";
import os from "os";

export default defineConfig({
  cacheDir: path.join(os.tmpdir(), "palestras-vitest-cache"),
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
