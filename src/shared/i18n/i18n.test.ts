import { describe, expect, it } from "vitest";
import { i18n } from "@/shared/i18n";

describe("i18n", () => {
  it("starts in spanish without waiting for anything", () => {
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.language).toBe("es");
    expect(i18n.t("nav.logOut")).toBe("Cerrar sesión");
  });

  it("reads keys from another namespace with its prefix", () => {
    expect(i18n.t("common:retry")).toBe("Reintentar");
  });
});
