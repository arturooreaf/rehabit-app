import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";
import path from "node:path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: {
    // Logic tests stay in node, where a stray browser global fails loudly;
    // only the tests that render a component pay for a DOM
    projects: [
      {
        extends: true,
        test: { name: "unit", environment: "node", include: ["src/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["src/test/setup-dom.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // The ui folder is shadcn code copied as is, and main.tsx only mounts the app
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        "src/shared/components/ui/**",
        "src/main.tsx",
      ],
      // Just under what the suite reaches today, so code merged without tests fails the run
      thresholds: { statements: 85, branches: 85, functions: 75, lines: 85 },
    },
  },
});
