import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/index.css";
import "@/shared/i18n";
import { router } from "@/app/router";
import { bootstrap } from "@/app/bootstrap";
import { RouterProvider } from "react-router-dom";

bootstrap(router);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
