import { useTranslation } from "react-i18next";

interface RoutePendingSkeletonProps {
  pathname: string;
}

export function RoutePendingSkeleton({
  pathname,
}: RoutePendingSkeletonProps) {
  const { t } = useTranslation();
  const isDashboard = ["/admin", "/shop", "/shipper"].some((route) =>
    pathname.startsWith(route),
  );

  return (
    <div
      aria-label={t("status.loading")}
      aria-live="polite"
      className={[
        "fixed inset-0 z-50 animate-pulse",
        isDashboard ? "bg-[#fbfbf5] text-black" : "bg-black text-white",
      ].join(" ")}
      role="status"
    >
      <span className="sr-only">{t("status.loading")}</span>
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="h-11 w-full rounded-full bg-current opacity-10" />
        <div className="mt-20 h-12 w-3/4 rounded bg-current opacity-10" />
        <div className="mt-5 h-5 w-1/2 rounded bg-current opacity-10" />
      </div>
    </div>
  );
}
