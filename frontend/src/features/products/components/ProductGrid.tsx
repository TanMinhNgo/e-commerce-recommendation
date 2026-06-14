import type { Product } from "@/features/products/types";
import { ProductCard } from "@/features/products/components/ProductCard";

interface ProductGridProps {
  impression?: string;
  personalized?: boolean;
  products: Product[];
}

export const ProductGrid = ({
  impression,
  personalized,
  products,
}: ProductGridProps) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
    {products.map((product) => (
      <ProductCard
        impression={impression}
        key={product._id}
        personalized={personalized}
        product={product}
      />
    ))}
  </div>
);
