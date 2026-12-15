import "i18next";
import type { defaultNS, resources } from "@/shared/i18n";

// A key that is not in the Spanish files fails the typecheck instead of
// showing the raw key on screen
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)["es"];
  }
}
