import { zodResolver } from "@hookform/resolvers/zod";
import { SearchIcon, XIcon } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  Category,
  ProductFilters,
} from "@/features/products/types";
import { useDebounce } from "@/hooks/useDebounce";

const filtersSchema = z.object({
  search: z.string().max(120),
  category: z.string(),
  minPrice: z.string(),
  maxPrice: z.string(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular"]),
});

type FilterForm = z.infer<typeof filtersSchema>;

interface CatalogFiltersProps {
  categories: Category[];
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  recentSearches: string[];
}

const toFilters = (values: FilterForm): ProductFilters => ({
  ...(values.search.trim() ? { search: values.search.trim() } : {}),
  ...(values.category ? { category: values.category } : {}),
  ...(values.minPrice ? { minPrice: Number(values.minPrice) } : {}),
  ...(values.maxPrice ? { maxPrice: Number(values.maxPrice) } : {}),
  sort: values.sort,
});

export const CatalogFilters = ({
  categories,
  filters,
  onChange,
  recentSearches,
}: CatalogFiltersProps) => {
  const { control, register, handleSubmit, reset, setValue } = useForm<FilterForm>({
    resolver: zodResolver(filtersSchema),
    defaultValues: {
      search: filters.search ?? "",
      category: filters.category ?? "",
      minPrice: filters.minPrice?.toString() ?? "",
      maxPrice: filters.maxPrice?.toString() ?? "",
      sort: filters.sort ?? "newest",
    },
  });
  const search = useWatch({ control, name: "search" });
  const debouncedSearch = useDebounce(search, 450);

  useEffect(() => {
    if (debouncedSearch.trim() !== (filters.search ?? "")) {
      onChange({ ...filters, search: debouncedSearch.trim() || undefined });
    }
  }, [debouncedSearch, filters, onChange]);

  const submit = (values: FilterForm): void => onChange(toFilters(values));

  const clear = (): void => {
    reset({
      search: "",
      category: "",
      minPrice: "",
      maxPrice: "",
      sort: "newest",
    });
    onChange({ sort: "newest" });
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => void handleSubmit(submit)(event)}
    >
      <div className="relative">
        <label className="sr-only" htmlFor="catalog-search">
          Tìm kiếm sản phẩm
        </label>
        <SearchIcon
          aria-hidden="true"
          className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-zinc-400"
        />
        <Input
          className="h-12 rounded-full pr-28 pl-11"
          id="catalog-search"
          placeholder="Tìm tên, mô tả hoặc thẻ..."
          {...register("search")}
        />
        <Button className="absolute top-1 right-1 h-10" size="sm" type="submit">
          Tìm kiếm
        </Button>
      </div>
      {recentSearches.length > 0 && !search ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-zinc-500">Gần đây:</span>
          {recentSearches.map((term) => (
            <button
              className="min-h-10 rounded-full border border-zinc-200 px-4 hover:border-black"
              key={term}
              onClick={() => {
                setValue("search", term);
                onChange({ ...filters, search: term });
              }}
              type="button"
            >
              {term}
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr_auto]">
        <label>
          <span className="sr-only">Danh mục</span>
          <select
            className="h-11 w-full rounded-lg border bg-white px-3 text-sm"
            {...register("category")}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Giá tối thiểu</span>
          <Input
            inputMode="numeric"
            min="0"
            placeholder="Giá từ"
            type="number"
            {...register("minPrice")}
          />
        </label>
        <label>
          <span className="sr-only">Giá tối đa</span>
          <Input
            inputMode="numeric"
            min="0"
            placeholder="Giá đến"
            type="number"
            {...register("maxPrice")}
          />
        </label>
        <label>
          <span className="sr-only">Sắp xếp sản phẩm</span>
          <select
            className="h-11 w-full rounded-lg border bg-white px-3 text-sm"
            {...register("sort")}
          >
            <option value="newest">Mới nhất</option>
            <option value="popular">Phổ biến</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
          </select>
        </label>
        <Button
          aria-label="Xóa lọc"
          onClick={clear}
          type="button"
          variant="outline"
        >
          <XIcon aria-hidden="true" />
          Xóa lọc
        </Button>
      </div>
    </form>
  );
};
