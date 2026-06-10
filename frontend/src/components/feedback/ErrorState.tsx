import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  description: string;
  onRetry?: () => void;
  requestId?: string;
  retryLabel?: string;
  title: string;
}

export const ErrorState = ({
  description,
  onRetry,
  requestId,
  retryLabel,
  title,
}: ErrorStateProps): ReactNode => (
  <section
    aria-live="polite"
    className="mx-auto max-w-lg px-6 py-16 text-center"
    role="alert"
  >
    <h2 className="font-heading text-2xl font-medium">{title}</h2>
    <p className="mt-3 text-muted-foreground">{description}</p>
    {requestId ? (
      <p className="mt-3 font-mono text-xs text-muted-foreground">{requestId}</p>
    ) : null}
    {onRetry && retryLabel ? (
      <Button className="mt-6" onClick={onRetry}>
        {retryLabel}
      </Button>
    ) : null}
  </section>
);
