import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";

type PlaceholderRoute =
  | "account"
  | "admin"
  | "cart"
  | "checkout"
  | "orders"
  | "products"
  | "shipper"
  | "shop";

interface PlaceholderPageProps {
  route: PlaceholderRoute;
}

export function PlaceholderPage({ route }: PlaceholderPageProps) {
  const { t } = useTranslation();
  const isDashboard = route === "admin" || route === "shop" || route === "shipper";

  const content = (
    <main className="grid min-h-[calc(100dvh-4rem)] place-items-center px-6 py-16">
      <div className="max-w-2xl text-balance">
        <p className="text-sm font-medium">{t("brand.name")}</p>
        <h1 className="font-display text-display-lg mt-5">
          {t(`routes.${route}.title`)}
        </h1>
        <p
          className={[
            "mt-5 text-lg",
            isDashboard ? "text-zinc-600" : "text-zinc-300",
          ].join(" ")}
        >
          {t(`routes.${route}.description`)}
        </p>
        <Button
          asChild
          className={isDashboard ? "mt-8" : "mt-8 border-white bg-black text-white hover:bg-white hover:text-black"}
          variant={isDashboard ? "default" : "outline"}
        >
          <Link to="/">{t("status.backHome")}</Link>
        </Button>
      </div>
    </main>
  );

  if (isDashboard) {
    return <DashboardShell workspace={route}>{content}</DashboardShell>;
  }

  return <StorefrontShell>{content}</StorefrontShell>;
}
