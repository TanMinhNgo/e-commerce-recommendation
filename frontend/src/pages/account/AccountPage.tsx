import {
  useAuth,
  useClerk,
  useUser,
} from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheckIcon,
  SmartphoneIcon,
  PackageIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserRoundIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { profileQueryOptions } from "@/features/account/queries/profileQueries";
import type { ApplicationRole } from "@/features/account/types";
import { AccountCommercePanel } from "@/features/account/components/AccountCommercePanel";

const roleContent: Record<ApplicationRole, string> = {
  customer: "Khách hàng",
  shop_staff: "Nhân viên cửa hàng",
  shipper: "Nhân viên giao hàng",
  admin: "Quản trị viên",
};

const roleNavigation: Record<
  ApplicationRole,
  { label: string; to: string; icon: typeof PackageIcon }[]
> = {
  customer: [{ label: "Đơn hàng của tôi", to: "/orders", icon: PackageIcon }],
  shop_staff: [
    { label: "Không gian cửa hàng", to: "/shop", icon: SettingsIcon },
    { label: "Đơn hàng của tôi", to: "/orders", icon: PackageIcon },
  ],
  shipper: [],
  admin: [
    { label: "Không gian quản trị", to: "/admin", icon: ShieldCheckIcon },
    { label: "Không gian cửa hàng", to: "/shop", icon: SettingsIcon },
  ],
};

function SignedInAccount() {
  const { openUserProfile } = useClerk();
  const { user } = useUser();
  const profile = useQuery(profileQueryOptions);
  const role = profile.data?.profile?.role ?? "customer";

  return (
    <main className="bg-white px-6 py-14 text-black md:py-20">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm text-zinc-500">Tài khoản Shoppy</p>
        <h1 className="font-display text-display-lg mt-3">Thông tin của bạn.</h1>
        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <section className="rounded-xl border p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex items-center gap-4">
                {user?.imageUrl ? (
                  <img
                    alt=""
                    className="size-16 rounded-full object-cover"
                    src={user.imageUrl}
                  />
                ) : (
                  <span className="grid size-16 place-items-center rounded-full bg-zinc-100">
                    <UserRoundIcon />
                  </span>
                )}
                <div>
                  <p className="font-heading text-2xl font-medium">
                    {user?.fullName ?? "Tài khoản Clerk"}
                  </p>
                  <p className="mt-1 text-zinc-500">
                    {user?.primaryEmailAddress?.emailAddress}
                  </p>
                </div>
              </div>
              <Button onClick={() => openUserProfile()} variant="outline">
                Quản lý trong Clerk
              </Button>
            </div>
            <div className="mt-8 rounded-xl bg-canvas-cream p-5">
              <div className="flex items-start gap-3">
                <BadgeCheckIcon className="mt-0.5 size-5" />
                <div>
                  <p className="font-medium">Danh tính do Clerk quản lý</p>
                  <p className="mt-1 text-sm leading-6 text-zinc-600">
                    Email, mật khẩu, ảnh đại diện, bảo mật và phiên đăng nhập được
                    chỉnh trong giao diện Clerk.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="rounded-xl bg-black p-6 text-white md:p-8">
            <p className="text-sm text-zinc-400">Hồ sơ commerce đồng bộ</p>
            <h2 className="font-heading mt-2 text-2xl font-medium">
              {profile.isPending ? "Đang tải vai trò..." : roleContent[role]}
            </h2>
            <p className="mt-3 leading-7 text-zinc-300">
              Vai trò này do backend Shoppy quản lý và quyết định các không gian
              vận hành bạn có thể truy cập.
            </p>
            <nav className="mt-7 space-y-2" aria-label="Điều hướng theo vai trò">
              {roleNavigation[role].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    className="flex min-h-12 items-center gap-3 rounded-lg border border-white/15 px-4 hover:bg-white/10"
                    key={item.to}
                    to={item.to}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            {role === "shipper" ? (
              <div className="mt-7 flex items-start gap-3 rounded-xl border border-white/15 p-4">
                <SmartphoneIcon className="mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="font-medium">Nghiệp vụ giao hàng dùng ứng dụng mobile</p>
                  <p className="mt-1 text-sm leading-6 text-zinc-300">
                    Web không cung cấp workspace shipper. Hãy mở ứng dụng Shoppy
                    trên điện thoại để nhận và cập nhật đơn giao.
                  </p>
                </div>
              </div>
            ) : null}
          </section>
        </div>
        {profile.data?.profile ? (
          <AccountCommercePanel profile={profile.data.profile} />
        ) : null}
      </div>
    </main>
  );
}

export function AccountPage() {
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <StorefrontShell>
      {!isLoaded ? (
        <main className="min-h-[60vh] animate-pulse bg-zinc-100" />
      ) : isSignedIn ? (
        <SignedInAccount />
      ) : (
        <main className="bg-white px-6 py-24 text-center text-black">
          <h1 className="font-display text-display-lg">Đăng nhập để mở tài khoản.</h1>
          <p className="mx-auto mt-5 max-w-xl text-zinc-600">
            Quản lý danh tính, xem vai trò Shoppy và truy cập các khu vực dành cho bạn.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild>
              <Link to="/sign-in">Đăng nhập</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/sign-up">Đăng ký</Link>
            </Button>
          </div>
        </main>
      )}
    </StorefrontShell>
  );
}
