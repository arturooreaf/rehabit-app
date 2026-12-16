import { describe, expect, it } from "vitest";
import { getInitials } from "@/features/patients/patient-initials";

describe("getInitials", () => {
  it("takes the first letter of the first two words", () => {
    expect(getInitials("Lucía Ferrer Gil")).toBe("LF");
  });

  it("uses a single letter for a one-word name", () => {
    expect(getInitials("Tomás")).toBe("T");
  });

  it("ignores spaces around and between the words", () => {
    expect(getInitials("  marta \t  rivas ")).toBe("MR");
  });

  it("returns an empty string for an empty or blank name", () => {
    expect(getInitials("")).toBe("");
    expect(getInitials("   ")).toBe("");
  });

  it("keeps accented letters", () => {
    expect(getInitials("álvaro écija")).toBe("ÁÉ");
  });
});
