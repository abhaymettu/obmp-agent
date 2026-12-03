import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["test/**/*.test.ts"], exclude: ["upstream/**", "node_modules/**"], testTimeout: 120000 } });
