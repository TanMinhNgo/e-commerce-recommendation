import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="grid min-h-dvh place-items-center bg-[#fbfbf5] px-6 text-black">
      <div className="max-w-xl text-center">
        <p className="text-sm font-medium">404</p>
        <h1 className="mt-5 text-4xl font-light tracking-tight">
          {t("status.notFoundTitle")}
        </h1>
        <p className="mt-4 text-zinc-600">
          {t("status.notFoundDescription")}
        </p>
        <Link
          className="mt-8 inline-flex min-h-11 items-center rounded-full bg-black px-6 text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          to="/"
        >
          {t("status.backHome")}
        </Link>
      </div>
    </main>
  );
}
