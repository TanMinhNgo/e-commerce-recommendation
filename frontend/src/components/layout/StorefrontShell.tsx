import type { ReactNode } from "react";
import { AppFooter } from "@/components/layout/AppFooter";
import { StorefrontNavigation } from "@/components/layout/StorefrontNavigation";

interface StorefrontShellProps {
  children: ReactNode;
}

export const StorefrontShell = ({
  children,
}: StorefrontShellProps): ReactNode => (
  <div className="min-h-dvh bg-black text-white">
    <header className="px-6 py-5">
      <StorefrontNavigation theme="dark" />
    </header>
    {children}
    <AppFooter theme="dark" />
  </div>
);
