import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface AppFooterProps {
  theme?: "dark" | "light";
}

export const AppFooter = ({
  theme = "dark",
}: AppFooterProps): React.ReactNode => {
  const { t } = useTranslation();
  const dark = theme === "dark";

  return (
    <footer
      className={cn(
        "border-t px-6 py-12",
        dark
          ? "border-hairline-dark bg-black text-white"
          : "border-hairline-light bg-white text-black",
      )}
    >
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="font-heading text-xl font-medium">{t("brand.name")}</p>
          <p className={cn("mt-3 max-w-md text-sm", dark ? "text-link-cool" : "text-shade-50")}>
            {t("footer.description")}
          </p>
        </div>
        <nav aria-label={t("footer.navigation")} className="flex flex-wrap gap-2 text-sm">
          <Link className="inline-flex min-h-11 items-center px-2" to="/products">
            {t("navigation.products")}
          </Link>
          <Link className="inline-flex min-h-11 items-center px-2" to="/orders">
            {t("navigation.orders")}
          </Link>
          <Link className="inline-flex min-h-11 items-center px-2" to="/account">
            {t("navigation.account")}
          </Link>
        </nav>
      </div>
    </footer>
  );
};
