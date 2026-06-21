import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { RecommendationSection } from "@/features/recommendations/components/RecommendationSection";

export function HomePage() {
  return (
    <StorefrontShell>
      <main>
        <section className="mx-auto grid min-h-[calc(100dvh-6rem)] max-w-[1600px] items-center gap-10 px-6 py-12 md:grid-cols-[0.85fr_1.15fr] md:py-16">
          <div className="relative z-10 max-w-2xl">
            <p className="mb-5 text-xs uppercase tracking-[0.18em] text-zinc-400">
              Mua sắm theo cách của bạn
            </p>
            <h1 className="font-display text-[clamp(3.25rem,7vw,6rem)] leading-[0.98] tracking-[0.015em]">
              Những món đồ hợp với nhịp sống của bạn.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-300">
              Khám phá bộ sưu tập được tuyển chọn từ sở thích, lượt xem và
              những xu hướng đang được quan tâm.
            </p>
            <Button
              asChild
              className="mt-9 border-2 border-white bg-black text-white hover:bg-white hover:text-black"
              size="lg"
              variant="outline"
            >
              <Link to="/products">
                Khám phá bộ sưu tập
                <ArrowRightIcon />
              </Link>
            </Button>
          </div>
          <div className="relative min-h-[58dvh] overflow-hidden rounded-xl md:min-h-[72dvh]">
            <picture>
              <source
                media="(max-width: 767px)"
                srcSet="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85"
              />
              <img
                alt="Không gian mua sắm hiện đại với các bộ sưu tập thời trang"
                className="absolute inset-0 size-full object-cover"
                decoding="async"
                fetchPriority="high"
                height={1200}
                sizes="(min-width: 768px) 58vw, 100vw"
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=88"
                width={1600}
              />
            </picture>
          </div>
        </section>
        <RecommendationSection
          description="Các lựa chọn thay đổi theo cách bạn khám phá Shoppy. Với khách mới, chúng tôi bắt đầu từ những sản phẩm nổi bật nhất."
          kind="feed"
          title="Được chọn cho bạn"
        />
        <section className="bg-black px-6 py-24 text-white md:py-32">
          <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1fr_1.2fr] md:items-end">
            <h2 className="font-display text-display-lg max-w-2xl">
              Tìm một món đồ tốt. Xây một phong cách riêng.
            </h2>
            <div className="md:justify-self-end">
              <p className="max-w-lg text-lg leading-8 text-zinc-300">
                Danh mục được cập nhật liên tục với giá, khuyến mãi và tồn kho
                trực tiếp từ cửa hàng.
              </p>
              <Button
                asChild
                className="mt-7 border-white/70 text-white hover:bg-white hover:text-black"
                variant="outline"
              >
                <Link to="/products?sort=newest">Xem hàng mới</Link>
              </Button>
            </div>
          </div>
        </section>
        <RecommendationSection
          description="Những sản phẩm đang thu hút nhiều lượt quan tâm trên Shoppy."
          kind="trending"
          title="Đang được săn đón"
        />
      </main>
    </StorefrontShell>
  );
}
