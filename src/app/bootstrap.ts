import type { createBrowserRouter } from "react-router-dom";
import { usePatientStore } from "@/features/patients/patients.store";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { setUnauthorizedHandler } from "@/shared/api/request";
import {
  removeTokenLeftByOlderVersions,
  subscribeToToken,
  watchOtherTabs,
} from "@/shared/auth/token-storage";

type AppRouter = Pick<ReturnType<typeof createBrowserRouter>, "navigate" | "state">;

export function bootstrap(router: AppRouter): () => void {
  removeTokenLeftByOlderVersions();

  const stopWatchingOtherTabs = watchOtherTabs(() => {
    void refreshAccessToken(null);
  });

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
