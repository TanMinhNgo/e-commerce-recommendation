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
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/95 px-6 py-5 backdrop-blur-md">
      <StorefrontNavigation theme="dark" />
    </header>
    <div className="pt-24">{children}</div>
    <AppFooter theme="dark" />
  </div>
);
