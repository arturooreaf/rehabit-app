import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import auth from "@/shared/i18n/locales/es/auth.json";
import common from "@/shared/i18n/locales/es/common.json";
import patients from "@/shared/i18n/locales/es/patients.json";
import schedule from "@/shared/i18n/locales/es/schedule.json";

export const defaultNS = "common";
export const resources = { es: { common, auth, patients, schedule } } as const;

void i18n.use(initReactI18next).init({
  lng: "es",
  fallbackLng: "es",
  defaultNS,
  resources,
  initAsync: false,
  interpolation: { escapeValue: false },
});

export { i18n };
