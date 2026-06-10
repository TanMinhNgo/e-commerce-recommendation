import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";

describe("shared feedback states", () => {
  it("renders an actionable empty state", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <EmptyState
        actionLabel="Browse products"
        description="There are no items yet."
        onAction={onAction}
        title="Empty cart"
      />,
    );

    await user.click(screen.getByRole("button", { name: "Browse products" }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("exposes error feedback and its support request ID", () => {
    render(
      <ErrorState
        description="Unable to load."
        requestId="request-123"
        title="Something went wrong"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load.");
    expect(screen.getByText("request-123")).toBeInTheDocument();
  });
});
