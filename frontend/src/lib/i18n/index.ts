import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import {
  resources,
  type SupportedLanguage,
} from "./resources";

const localeStorageKey = "shoppy.locale";
const defaultLanguage: SupportedLanguage = "vi";

const isSupportedLanguage = (
  language: string | null,
): language is SupportedLanguage =>
  language === "vi" || language === "en";

const storedLanguage = localStorage.getItem(localeStorageKey);
const initialLanguage = isSupportedLanguage(storedLanguage)
  ? storedLanguage
  : defaultLanguage;

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: defaultLanguage,
  supportedLngs: ["vi", "en"],
  interpolation: {
    escapeValue: false,
  },
});

const applyDocumentLanguage = (language: string): void => {
  const resolvedLanguage: SupportedLanguage =
    language.startsWith("en") ? "en" : "vi";
  document.documentElement.lang = resolvedLanguage;
  localStorage.setItem(localeStorageKey, resolvedLanguage);
};

applyDocumentLanguage(initialLanguage);
i18n.on("languageChanged", applyDocumentLanguage);

export { i18n };
