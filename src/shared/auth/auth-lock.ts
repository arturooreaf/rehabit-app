const AUTH_LOCK_NAME = "rehabit-auth";

export function withAuthLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator === "undefined" || !navigator.locks) {
    return task();
  }
  return navigator.locks.request(AUTH_LOCK_NAME, task);
}
