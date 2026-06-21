import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProductImage } from "@/features/products/types";
import { buildIKUrl } from "@/utils/buildIKUrl";

export const ReviewGallery = ({ images }: { images: ProductImage[] }) => {
  const [selected, setSelected] = useState<ProductImage>();

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        {images.map((image) => (
          <button
            aria-label={`Xem ảnh ${image.name}`}
            className="size-20 overflow-hidden rounded-lg bg-zinc-100"
            key={image.fileId}
            onClick={() => setSelected(image)}
            type="button"
          >
            <img
              alt={image.name}
              className="size-full object-cover"
              decoding="async"
              height={80}
              loading="lazy"
              sizes="80px"
              src={buildIKUrl(image.thumbnailUrl ?? image.url, {
                width: 400,
                quality: 80,
                format: "auto",
              })}
              width={80}
            />
          </button>
        ))}
      </div>
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(undefined)}>
        <DialogContent className="max-w-4xl bg-black p-3 text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>Ảnh đánh giá</DialogTitle>
            <DialogDescription>{selected?.name}</DialogDescription>
          </DialogHeader>
          {selected ? (
            <img
              alt={selected.name}
              className="max-h-[80dvh] w-full rounded-lg object-contain"
              decoding="async"
              height={1200}
              src={buildIKUrl(selected.url, { width: 1200, quality: 90 })}
              width={1200}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
};
