import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { ShieldXIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";
import { Button } from "@/components/ui/button";
import { canAccessWorkspace } from "@/features/account/accessPolicy";
import { profileQueryOptions } from "@/features/account/queries/profileQueries";

export function AdminPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const profile = useQuery({
    ...profileQueryOptions,
    enabled: isLoaded && isSignedIn,
  });
  const role = profile.data?.profile?.role;
  const allowed = role ? canAccessWorkspace(role, "admin") : false;

  return (
    <DashboardShell workspace="admin">
      {!isLoaded || profile.isPending ? (
        <main
          aria-label="Đang tải quyền quản trị"
          className="min-h-[calc(100dvh-4rem)] animate-pulse bg-zinc-100"
          role="status"
        />
      ) : !isSignedIn ? (
        <AdminAccessMessage
          description="Đăng nhập bằng tài khoản quản trị viên."
          link="/sign-in"
          linkLabel="Đăng nhập"
          title="Cần đăng nhập"
        />
      ) : !allowed ? (
        <AdminAccessMessage
          description="Workspace này chỉ dành cho admin. Backend vẫn kiểm tra role trên mọi request."
          link="/account"
          linkLabel="Xem tài khoản"
          title="Bạn không có quyền truy cập"
        />
      ) : (
        <PlaceholderPage route="admin" />
      )}
    </DashboardShell>
  );
}

function AdminAccessMessage({
  description,
  link,
  linkLabel,
  title,
}: {
  description: string;
  link: string;
  linkLabel: string;
  title: string;
}) {
  return (
    <main className="grid min-h-[calc(100dvh-4rem)] place-items-center px-6 py-16">
      <div className="max-w-lg text-center">
        <ShieldXIcon aria-hidden="true" className="mx-auto size-9 text-zinc-400" />
        <h1 className="font-heading mt-5 text-3xl font-medium">{title}</h1>
        <p className="mt-3 leading-7 text-zinc-600">{description}</p>
        <Button asChild className="mt-6">
          <Link to={link}>{linkLabel}</Link>
        </Button>
      </div>
    </main>
  );
}
