import { MinusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { CartItem } from "@/features/cart/types";
import { buildIKUrl } from "@/utils/buildIKUrl";
import { formatPrice } from "@/utils/formatPrice";

interface CartItemRowProps {
  compact?: boolean;
  item: CartItem;
  onRemove: () => void;
  onUpdate: (quantity: number) => void;
}

export const CartItemRow = ({
  compact = false,
  item,
  onRemove,
  onUpdate,
}: CartItemRowProps) => (
  <article className="grid grid-cols-[88px_1fr] gap-4 border-b py-5 last:border-b-0">
    <Link
      className="aspect-square overflow-hidden rounded-lg bg-zinc-100"
      to={`/products/${item.slug}`}
    >
      {item.image ? (
        <img
          alt={item.name}
          className="size-full object-cover"
          height={400}
          loading="lazy"
          src={buildIKUrl(item.image, { width: 400, quality: 80, format: "auto" })}
          width={400}
        />
      ) : null}
    </Link>
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link className="font-medium hover:underline" to={`/products/${item.slug}`}>
            {item.name}
          </Link>
          {item.variantName ? (
            <p className="mt-1 text-sm text-zinc-500">
              {item.variantName}
              {item.variantSku ? ` · ${item.variantSku}` : ""}
            </p>
          ) : null}
          {item.variantAttributes ? (
            <p className="mt-1 text-xs text-zinc-500">
              {Object.entries(item.variantAttributes)
                .map(([key, value]) => `${key}: ${value}`)
                .join(" · ")}
            </p>
          ) : null}
        </div>
        <Button aria-label={`Xóa ${item.name}`} onClick={onRemove} size="icon-sm" variant="ghost">
          <Trash2Icon />
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex h-10 items-center rounded-full border">
          <Button
            aria-label="Giảm số lượng"
            onClick={() => onUpdate(Math.max(0, item.quantity - 1))}
            size="icon-sm"
            variant="ghost"
          >
            <MinusIcon />
          </Button>
          <span className="w-8 text-center text-sm">{item.quantity}</span>
          <Button
            aria-label="Tăng số lượng"
            disabled={item.quantity >= item.stock}
            onClick={() => onUpdate(item.quantity + 1)}
            size="icon-sm"
            variant="ghost"
          >
            <PlusIcon />
          </Button>
        </div>
        <div className="text-right">
          <p className="font-medium">{formatPrice(item.lineTotal, "en-US", "USD")}</p>
          {!compact && item.isOnSale ? (
            <p className="text-xs text-zinc-500">
              Tiết kiệm {formatPrice(item.saleDiscount * item.quantity, "en-US", "USD")}
            </p>
          ) : null}
        </div>
      </div>
      {item.quantity >= item.stock ? (
        <p className="mt-2 text-xs text-amber-700">Đã đạt số lượng tồn kho tối đa.</p>
      ) : null}
    </div>
  </article>
);
