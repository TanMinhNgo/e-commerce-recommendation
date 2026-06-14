import { render } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";

describe("shared feedback accessibility", () => {
  it("renders empty and error states without axe violations", async () => {
    const { container } = render(
      <main>
        <EmptyState
          actionLabel="Browse products"
          description="There are no items yet."
          onAction={vi.fn()}
          title="Empty cart"
        />
        <ErrorState
          description="The request could not be completed."
          onRetry={vi.fn()}
          retryLabel="Try again"
          title="Request failed"
        />
      </main>,
    );

    expect((await axe(container)).violations).toEqual([]);
  });

  it("renders a labelled confirmation dialog without axe violations", async () => {
    const { baseElement } = render(
      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel="Confirm"
        description="This action changes the order state."
        onConfirm={vi.fn()}
        onOpenChange={vi.fn()}
        open
        title="Confirm action"
      />,
    );

    expect((await axe(baseElement)).violations).toEqual([]);
  });
});
