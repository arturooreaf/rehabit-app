import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import "@/shared/i18n";

// Testing Library only cleans up by itself when vitest globals are on, and
// they are off so every test imports what it uses
afterEach(() => {
  cleanup();
});
