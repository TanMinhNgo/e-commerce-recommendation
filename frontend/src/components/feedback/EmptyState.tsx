import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  actionLabel?: string;
  description: string;
  icon?: ReactNode;
  onAction?: () => void;
  title: string;
}

export const EmptyState = ({
  actionLabel,
  description,
  icon,
  onAction,
  title,
}: EmptyStateProps): ReactNode => (
  <section className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center">
    {icon ? (
      <div className="mb-5 grid size-12 place-items-center rounded-full bg-muted">
        {icon}
      </div>
    ) : null}
    <h2 className="font-heading text-2xl font-medium">{title}</h2>
    <p className="mt-3 text-muted-foreground">{description}</p>
    {actionLabel && onAction ? (
      <Button className="mt-6" onClick={onAction}>
        {actionLabel}
      </Button>
    ) : null}
  </section>
);
