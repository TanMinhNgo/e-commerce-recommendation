import { Skeleton } from "@/components/ui/skeleton";

export const ProductGridSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }, (_, index) => (
      <div key={index}>
        <Skeleton className="aspect-[4/5] rounded-xl" />
        <Skeleton className="mt-4 h-6 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/2" />
        <Skeleton className="mt-4 h-5 w-1/3" />
      </div>
    ))}
  </div>
);
