import { afterEach, describe, expect, it, vi } from "vitest";
import { withAuthLock } from "@/shared/auth/auth-lock";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("withAuthLock", () => {
  it("runs the task while holding the rehabit-auth lock", async () => {
    const lockNames: string[] = [];
    vi.stubGlobal("navigator", {
      locks: {
        request: (name: string, task: () => Promise<unknown>) => {
          lockNames.push(name);
          return task();
        },
      },
    });

    await expect(withAuthLock(async () => "done")).resolves.toBe("done");
    expect(lockNames).toEqual(["rehabit-auth"]);
  });

  it("still runs the task in a browser without the Web Locks api", async () => {
    vi.stubGlobal("navigator", {});

    await expect(withAuthLock(async () => "done")).resolves.toBe("done");
  });

  it("passes the task's error on", async () => {
    vi.stubGlobal("navigator", {});

    await expect(
      withAuthLock(async () => {
        throw new Error("api down");
      }),
    ).rejects.toThrow("api down");
  });
});
