import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/integration/**/*.test.ts"], globalSetup: ["./tests/integration/global-setup.ts"], setupFiles: ["./tests/integration/setup.ts"], pool: "forks", poolOptions: { forks: { singleFork: true } }, fileParallelism: false, testTimeout: 30000, hookTimeout: 120000 },
});
