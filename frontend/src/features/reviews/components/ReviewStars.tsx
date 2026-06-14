import { StarIcon } from "lucide-react";
import { cn } from "@/utils/cn";

export const ReviewStars = ({
  label,
  rating,
}: {
  label?: string;
  rating: number;
}) => (
  <span
    aria-label={label ?? `${String(rating)} trên 5 sao`}
    className="inline-flex gap-1"
    role="img"
  >
    {Array.from({ length: 5 }, (_, index) => (
      <StarIcon
        aria-hidden="true"
        className={cn(
          "size-4",
          index < rating ? "fill-black text-black" : "text-zinc-300",
        )}
        key={index}
      />
    ))}
  </span>
);
