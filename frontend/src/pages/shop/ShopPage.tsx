import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { BoxesIcon, ClipboardListIcon, ShieldXIcon, TagsIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { profileQueryOptions } from "@/features/account/queries/profileQueries";
import { canAccessWorkspace } from "@/features/account/accessPolicy";
import { FulfillmentQueue } from "@/features/shop-staff/components/FulfillmentQueue";
import { MerchandisingWorkspace } from "@/features/shop-staff/components/MerchandisingWorkspace";
import { ProductWorkspace } from "@/features/shop-staff/components/ProductWorkspace";

export function ShopPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const profile = useQuery({
    ...profileQueryOptions,
    enabled: isLoaded && isSignedIn,
  });
  const role = profile.data?.profile?.role;
  const allowed = role ? canAccessWorkspace(role, "shop") : false;

  return (
    <DashboardShell workspace="shop">
      {!isLoaded || profile.isPending ? (
        <main className="min-h-[calc(100dvh-4rem)] animate-pulse bg-zinc-100" />
      ) : !isSignedIn ? (
        <AccessMessage
          description="Đăng nhập bằng tài khoản nhân viên cửa hàng hoặc admin."
          link="/sign-in"
          linkLabel="Đăng nhập"
          title="Cần đăng nhập"
        />
      ) : !allowed ? (
        <AccessMessage
          description="Workspace này chỉ dành cho shop_staff và admin. Backend vẫn kiểm tra role trên mọi request."
          link="/account"
          linkLabel="Xem tài khoản"
          title="Bạn không có quyền truy cập"
        />
      ) : (
        <main className="px-4 py-8 md:px-8 md:py-10">
          <div className="mx-auto max-w-[1400px]">
            <div>
              <p className="text-sm text-zinc-500">Vận hành cửa hàng</p>
              <h1 className="font-display mt-2 text-4xl font-medium tracking-tight md:text-5xl">
                Shop staff workspace
              </h1>
              <p className="mt-3 max-w-2xl text-zinc-600">
                Xử lý đơn đã thanh toán, quản lý dữ liệu catalog và tạo chương
                trình khuyến mãi.
              </p>
            </div>
            <Tabs className="mt-8" defaultValue="orders">
              <TabsList className="h-auto w-full justify-start overflow-x-auto bg-transparent p-0" variant="line">
                <TabsTrigger className="min-h-11 flex-none px-4" value="orders">
                  <ClipboardListIcon /> Đơn cần xử lý
                </TabsTrigger>
                <TabsTrigger className="min-h-11 flex-none px-4" value="products">
                  <BoxesIcon /> Sản phẩm
                </TabsTrigger>
                <TabsTrigger className="min-h-11 flex-none px-4" value="merchandising">
                  <TagsIcon /> Danh mục & voucher
                </TabsTrigger>
              </TabsList>
              <TabsContent className="mt-8" value="orders">
                <FulfillmentQueue />
              </TabsContent>
              <TabsContent className="mt-8" value="products">
                <ProductWorkspace />
              </TabsContent>
              <TabsContent className="mt-8" value="merchandising">
                <MerchandisingWorkspace />
              </TabsContent>
            </Tabs>
          </div>
        </main>
      )}
    </DashboardShell>
  );
}

function AccessMessage({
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
        <ShieldXIcon className="mx-auto size-9 text-zinc-400" />
        <h1 className="font-heading mt-5 text-3xl font-medium">{title}</h1>
        <p className="mt-3 leading-7 text-zinc-600">{description}</p>
        <Button asChild className="mt-6">
          <Link to={link}>{linkLabel}</Link>
        </Button>
      </div>
    </main>
  );
}
