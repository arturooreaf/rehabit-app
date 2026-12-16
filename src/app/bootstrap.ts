import type { createBrowserRouter } from "react-router-dom";
import { usePatientStore } from "@/features/patients/patients.store";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { setUnauthorizedHandler } from "@/shared/api/request";
import { subscribeToToken, watchOtherTabs } from "@/shared/auth/token-storage";

type AppRouter = Pick<ReturnType<typeof createBrowserRouter>, "navigate" | "state">;

// shared and the features cannot know each other, so the app wires what has to
// happen when a session ends: here and in other tabs, by logout or by a 401
export function bootstrap(router: AppRouter): () => void {
  const stopWatchingOtherTabs = watchOtherTabs();

  const unsubscribe = subscribeToToken((token) => {
    if (token === null) {
      usePatientStore.getState().reset();
      useScheduleStore.getState().reset();
    }
  });

  setUnauthorizedHandler(() => {
    void router.navigate("/login", {
      replace: true,
      state: { from: router.state.location },
    });
  });

  return () => {
    stopWatchingOtherTabs();
    unsubscribe();
    setUnauthorizedHandler(() => {});
  };
}
