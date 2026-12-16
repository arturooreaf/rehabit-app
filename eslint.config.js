import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import { readdirSync } from "node:fs";
import path from "node:path";

// Dependencies go app -> features -> shared. A relative import would slip past
// these rules, so every import inside src goes through the @/ alias.
const aliasOnly = {
  regex: "^\\.{1,2}/",
  message: "Import with the @/ alias so the layer rules can see where the import goes.",
};
const noApp = {
  regex: "^@/app(/|$)",
  message: "Only app/ wires the features together; nothing else imports from it.",
};
const noFeatures = {
  regex: "^@/features(/|$)",
  message: "shared/ is used by every feature, so it cannot depend on any of them.",
};

// Read from disk so a new feature is covered without touching this file.
// Resolved from this file, not the cwd, so editors and subfolder runs still load it
const features = readdirSync(path.join(import.meta.dirname, "src/features"), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

function restrictImports(...patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

export default defineConfig([
  globalIgnores(["dist", "coverage"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: restrictImports(aliasOnly),
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: restrictImports(aliasOnly, noApp, noFeatures),
  },
  ...features.map((feature) => ({
    files: [`src/features/${feature}/**/*.{ts,tsx}`],
    rules: restrictImports(aliasOnly, noApp, {
      regex: `^@/features/(?!${feature}/)[^/]+/`,
      message: "Import another feature only through its index.ts, never its internals.",
    }),
  })),
  {
    files: ["src/shared/components/ui/**"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  eslintConfigPrettier,
]);
