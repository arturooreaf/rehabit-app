import { describe, expect, it } from "vitest";
import { getRedirectTarget } from "@/features/auth/redirect-target";

describe("getRedirectTarget", () => {
  it("goes back to the page that asked for the login", () => {
    const state = { from: { pathname: "/patients", search: "?page=2", hash: "#top" } };

    expect(getRedirectTarget(state)).toBe("/patients?page=2#top");
  });

  it("accepts a location without search or hash", () => {
    expect(getRedirectTarget({ from: { pathname: "/patients" } })).toBe("/patients");
  });

  it("goes to the schedule when there is no state", () => {
    expect(getRedirectTarget(null)).toBe("/schedule");
    expect(getRedirectTarget(undefined)).toBe("/schedule");
  });

  it("goes to the schedule when the state has another shape", () => {
    expect(getRedirectTarget({ from: "/patients" })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: 42 } })).toBe("/schedule");
  });

  it("never leaves the app", () => {
    expect(getRedirectTarget({ from: { pathname: "//evil.example.com" } })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: "https://evil.example.com" } })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: "/\\evil.example.com" } })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: "/\\/evil.example.com" } })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: "//[not-a-host" } })).toBe("/schedule");
  });

  it("does not send the user back to the login page", () => {
    expect(getRedirectTarget({ from: { pathname: "/login" } })).toBe("/schedule");
    expect(getRedirectTarget({ from: { pathname: "/Login/" } })).toBe("/schedule");
  });
});
