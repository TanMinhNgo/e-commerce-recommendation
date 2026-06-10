import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  isRouteErrorResponse,
  Link,
  useRevalidator,
  useRouteError,
} from "react-router-dom";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/button";

export function RouteErrorBoundary() {
  const error = useRouteError();
  const revalidator = useRevalidator();
  const { reset } = useQueryErrorResetBoundary();
  const { t } = useTranslation();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  const retry = (): void => {
    reset();
    void revalidator.revalidate();
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#fbfbf5] px-6 text-black">
      <div className="max-w-xl text-center">
        <p className="text-sm font-medium">Shoppy</p>
        <ErrorState
          description={
            isNotFound
              ? t("status.notFoundDescription")
              : t("status.routeErrorDescription")
          }
          onRetry={isNotFound ? undefined : retry}
          retryLabel={t("status.retry")}
          title={
            isNotFound
              ? t("status.notFoundTitle")
              : t("status.routeErrorTitle")
          }
        />
        <div className="-mt-10 flex justify-center">
          <Button asChild variant="outline">
            <Link to="/">{t("status.backHome")}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
