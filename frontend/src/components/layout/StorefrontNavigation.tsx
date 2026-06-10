import { MenuIcon, ShoppingBagIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router-dom";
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
import { useGuestCartStore } from "@/store/useGuestCartStore";
import { useUIStore } from "@/store/useUIStore";

const navigationItems = [
  { key: "navigation.home", to: "/" },
  { key: "navigation.products", to: "/products" },
  { key: "navigation.cart", to: "/cart" },
  { key: "navigation.orders", to: "/orders" },
  { key: "navigation.account", to: "/account" },
] as const;

interface StorefrontNavigationProps {
  theme?: "dark" | "light";
}

export function StorefrontNavigation({
  theme = "dark",
}: StorefrontNavigationProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const itemCount = useGuestCartStore((state) => state.optimisticItemCount);
  const mobileNavigationOpen = useUIStore(
    (state) => state.mobileNavigationOpen,
  );
  const setMobileNavigationOpen = useUIStore(
    (state) => state.setMobileNavigationOpen,
  );
  const dark = theme === "dark";

  return (
    <Sheet
      open={mobileNavigationOpen}
      onOpenChange={setMobileNavigationOpen}
    >
      <nav
        aria-label={t("navigation.primary")}
        className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-5"
      >
        <Link
          className="inline-flex min-h-11 items-center font-heading text-xl font-medium"
          to="/"
        >
          {t("brand.name")}
        </Link>
        <div className="hidden items-center gap-6 md:flex">
          {navigationItems.slice(0, 3).map((item) => (
            <NavLink
              className={({ isActive }) =>
                cn(
                  "rounded-sm py-2 text-sm transition-colors",
                  isActive
                    ? dark
                      ? "text-white"
                      : "text-black"
                    : dark
                      ? "text-zinc-400 hover:text-white"
                      : "text-zinc-600 hover:text-black",
                )
              }
              end={item.to === "/"}
              key={item.key}
              to={item.to}
            >
              {t(item.key)}
            </NavLink>
          ))}
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <Link
            aria-label={t("navigation.cartItemCount", { count: itemCount })}
            className={cn(
              "relative grid size-11 place-items-center rounded-full border",
              dark ? "border-white/40" : "border-black/30",
            )}
            to="/cart"
          >
            <ShoppingBagIcon aria-hidden="true" className="size-4" />
            {itemCount > 0 ? (
              <span className="absolute -top-1 -right-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-aloe px-1 text-xs font-medium text-black">
                {itemCount}
              </span>
            ) : null}
          </Link>
          <LanguageSwitch theme={theme} />
        </div>
        <SheetTrigger asChild>
          <Button
            aria-label={t("navigation.openMenu")}
            className={cn(
              "md:hidden",
              dark && "border-white/40 text-white hover:bg-white/10",
            )}
            size="icon"
            variant="outline"
          >
            <MenuIcon />
          </Button>
        </SheetTrigger>
      </nav>
      <SheetContent
        className={cn(
          "w-[min(90vw,24rem)] p-0",
          dark && "border-hairline-dark bg-black text-white",
        )}
      >
          <SheetHeader className="border-b p-6 text-left">
            <SheetTitle className={dark ? "text-white" : undefined}>
              {t("brand.name")}
            </SheetTitle>
            <SheetDescription className={dark ? "text-zinc-400" : undefined}>
              {t("navigation.mobileDescription")}
            </SheetDescription>
          </SheetHeader>
          <nav
            aria-label={t("navigation.mobile")}
            className="flex flex-col px-4 py-5"
          >
            {navigationItems.map((item) => {
              const active =
                item.to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center rounded-md px-4 text-base",
                    active
                      ? dark
                        ? "bg-white text-black"
                        : "bg-black text-white"
                      : dark
                        ? "text-zinc-300 hover:bg-white/10"
                        : "text-zinc-700 hover:bg-zinc-100",
                  )}
                  key={item.key}
                  onClick={() => setMobileNavigationOpen(false)}
                  to={item.to}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto border-t p-5">
            <LanguageSwitch theme={theme} />
          </div>
      </SheetContent>
    </Sheet>
  );
}
