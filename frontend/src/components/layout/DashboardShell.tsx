import { useUser } from "@clerk/react";
import { LayoutDashboardIcon, MenuIcon, StoreIcon, TruckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router-dom";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/useUIStore";

type Workspace = "admin" | "shipper" | "shop";

interface DashboardShellProps {
  children: ReactNode;
  workspace: Workspace;
}

const workspaceItems = [
  { icon: StoreIcon, key: "navigation.shop", role: "shop_staff", to: "/shop" },
  { icon: TruckIcon, key: "navigation.shipper", role: "shipper", to: "/shipper" },
  { icon: LayoutDashboardIcon, key: "navigation.admin", role: "admin", to: "/admin" },
] as const;

export const DashboardShell = ({
  children,
  workspace,
}: DashboardShellProps): ReactNode => {
  const { user } = useUser();
  const { t } = useTranslation();
  const mobileNavigationOpen = useUIStore(
    (state) => state.mobileNavigationOpen,
  );
  const setMobileNavigationOpen = useUIStore(
    (state) => state.setMobileNavigationOpen,
  );
  const role =
    typeof user?.publicMetadata.role === "string"
      ? user.publicMetadata.role
      : undefined;
  const visibleItems = workspaceItems.filter(
    (item) => item.role === role || item.to === `/${workspace}`,
  );

  const navigation = (
    <nav aria-label={t("navigation.workspace")} className="space-y-1">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            className={({ isActive }) =>
              cn(
                "flex min-h-12 items-center gap-3 rounded-md px-4 text-sm font-medium",
                isActive
                  ? "bg-black text-white"
                  : "text-zinc-700 hover:bg-white",
              )
            }
            key={item.to}
            onClick={() => setMobileNavigationOpen(false)}
            to={item.to}
          >
            <Icon aria-hidden="true" className="size-4" />
            {t(item.key)}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <Sheet
      open={mobileNavigationOpen}
      onOpenChange={setMobileNavigationOpen}
    >
      <div className="min-h-dvh bg-canvas-cream text-black md:grid md:grid-cols-[16rem_1fr]">
      <aside className="hidden border-r border-hairline-light bg-white p-5 md:flex md:flex-col">
        <Link
          className="inline-flex min-h-11 items-center font-heading text-xl font-medium"
          to="/"
        >
          {t("brand.name")}
        </Link>
        <div className="mt-8">{navigation}</div>
        <div className="mt-auto pt-8">
          <LanguageSwitch />
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-16 items-center justify-between border-b border-hairline-light bg-white px-4 md:px-8">
          <SheetTrigger asChild>
            <Button
              aria-label={t("navigation.openMenu")}
              className="md:hidden"
              size="icon"
              variant="outline"
            >
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <p className="font-heading text-lg font-medium">
            {t(`routes.${workspace}.title`)}
          </p>
          <Link
            className="inline-flex min-h-11 items-center text-sm text-zinc-600 hover:text-black"
            to="/"
          >
            {t("status.backHome")}
          </Link>
        </header>
        {children}
      </div>
      </div>
      <SheetContent className="w-[min(90vw,22rem)] p-0" side="left">
        <SheetHeader className="border-b p-6 text-left">
          <SheetTitle>{t("brand.name")}</SheetTitle>
          <SheetDescription>
            {t("navigation.workspaceDescription")}
          </SheetDescription>
        </SheetHeader>
        <div className="p-4">{navigation}</div>
        <div className="mt-auto border-t p-5">
          <LanguageSwitch />
        </div>
      </SheetContent>
    </Sheet>
  );
};
