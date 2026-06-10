import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <StorefrontShell>
      <main>
      <section className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-7xl flex-col justify-center px-6 py-16">
        <p className="mb-5 text-xs uppercase tracking-[0.18em] text-zinc-400">
          {t("home.eyebrow")}
        </p>
        <h1 className="font-display text-display-xl max-w-5xl">
          {t("home.title")}
        </h1>
        <p className="mt-8 max-w-2xl text-lg leading-7 text-zinc-300">
          {t("home.description")}
        </p>
        <div className="mt-10">
          <Button asChild className="border-2 border-white bg-black text-white hover:bg-white hover:text-black" size="lg" variant="outline">
            <Link to="/products">{t("home.action")}</Link>
          </Button>
        </div>
      </section>
      </main>
    </StorefrontShell>
  );
}
