import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SupportedLanguage } from "../lib/i18n/resources";
import { cn } from "@/lib/utils";

const languageOptions: {
  code: SupportedLanguage;
  shortLabel: string;
  translationKey: "language.vietnamese" | "language.english";
}[] = [
  {
    code: "vi",
    shortLabel: "VI",
    translationKey: "language.vietnamese",
  },
  {
    code: "en",
    shortLabel: "EN",
    translationKey: "language.english",
  },
];

interface LanguageSwitchProps {
  theme?: "dark" | "light";
}

export function LanguageSwitch({ theme = "light" }: LanguageSwitchProps) {
  const { i18n, t } = useTranslation();
  const currentLanguage: SupportedLanguage =
    i18n.resolvedLanguage?.startsWith("en") ? "en" : "vi";

  const changeLanguage = (language: SupportedLanguage): void => {
    void i18n.changeLanguage(language);
  };

  return (
    <div
      aria-label={t("navigation.language")}
      className={cn(
        "inline-flex min-h-11 items-center gap-1 rounded-full border p-1 text-sm",
        theme === "dark"
          ? "border-white/40 bg-black text-white"
          : "border-hairline-light bg-white text-black",
      )}
      role="group"
    >
      <Languages aria-hidden="true" className="ml-2 size-4" />
      {languageOptions.map((option) => {
        const isActive = currentLanguage === option.code;
        return (
          <button
            aria-label={t("language.switchTo", {
              language: t(option.translationKey),
            })}
            aria-pressed={isActive}
            className={[
              "min-h-11 rounded-full px-3 font-medium transition-colors",
              isActive
                ? theme === "dark"
                  ? "bg-white text-black"
                  : "bg-black text-white"
                : theme === "dark"
                  ? "text-zinc-300 hover:bg-white/10 hover:text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-black",
            ].join(" ")}
            key={option.code}
            onClick={() => changeLanguage(option.code)}
            type="button"
          >
            {option.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
