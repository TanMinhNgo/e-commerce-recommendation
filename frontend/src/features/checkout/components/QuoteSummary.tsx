import type { CheckoutQuote } from "@/features/checkout/types";
import { formatPrice } from "@/utils/formatPrice";

export const QuoteSummary = ({ quote }: { quote: CheckoutQuote }) => (
  <aside className="rounded-xl bg-canvas-cream p-6">
    <h2 className="font-heading text-xl font-medium">Báo giá từ cửa hàng</h2>
    <p className="mt-2 text-sm text-zinc-600">
      Giá và tồn kho được tính lại trực tiếp từ máy chủ.
    </p>
    <dl className="mt-6 space-y-3 text-sm">
      <div className="flex justify-between gap-4">
        <dt>Giá gốc</dt>
        <dd>{formatPrice(quote.originalSubtotal, "en-US", "USD")}</dd>
      </div>
      <div className="flex justify-between gap-4 text-emerald-700">
        <dt>Giảm giá sản phẩm</dt>
        <dd>-{formatPrice(quote.productDiscount, "en-US", "USD")}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Tạm tính</dt>
        <dd>{formatPrice(quote.subtotal, "en-US", "USD")}</dd>
      </div>
      <div className="flex justify-between gap-4 text-emerald-700">
        <dt>Voucher{quote.voucherCode ? ` (${quote.voucherCode})` : ""}</dt>
        <dd>-{formatPrice(quote.discount, "en-US", "USD")}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Giao hàng tiêu chuẩn</dt>
        <dd>
          {quote.shipping === 0
            ? "Miễn phí"
            : formatPrice(quote.shipping, "en-US", "USD")}
        </dd>
      </div>
    </dl>
    <div className="mt-5 flex justify-between border-t pt-5 text-xl font-medium">
      <span>Tổng cộng</span>
      <span>{formatPrice(quote.total, "en-US", "USD")}</span>
    </div>
  </aside>
);
