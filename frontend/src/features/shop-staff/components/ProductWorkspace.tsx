import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowDownIcon, ArrowUpIcon, ImagePlusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { categoriesQueryOptions } from "@/features/products/queries/productQueries";
import {
  createStaffProduct,
  removeStaffProductImage,
  updateStaffProduct,
  uploadStaffProductImage,
} from "@/features/shop-staff/queries/shopStaffQueries";
import type {
  ProductInput,
  StaffProduct,
} from "@/features/shop-staff/types";
import { buildIKUrl } from "@/utils/buildIKUrl";
import { getStaffErrorMessage } from "@/features/shop-staff/utils/staffError";

const optionalSaleSchema = z.object({
  enabled: z.boolean(),
  price: z.coerce.number().int().nonnegative(),
  startsAt: z.string(),
  endsAt: z.string(),
});

const productFormSchema = z.object({
  productId: z.string().trim(),
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(160),
  slug: z.string().trim().max(180),
  description: z.string().trim().min(1, "Nhập mô tả.").max(5000),
  price: z.coerce.number().int().nonnegative(),
  stock: z.coerce.number().int().nonnegative(),
  sale: optionalSaleSchema,
  categories: z.array(z.string()).max(10),
  tags: z.string(),
  isActive: z.boolean(),
  variants: z.array(z.object({
    sku: z.string().trim().min(1).max(80),
    name: z.string().trim().min(1).max(160),
    attributes: z.string(),
    price: z.coerce.number().int().nonnegative(),
    stock: z.coerce.number().int().nonnegative(),
    isActive: z.boolean(),
    sale: optionalSaleSchema,
  })).max(100),
}).superRefine((value, context) => {
  if (value.variants.length > 0 && value.sale.enabled) {
    context.addIssue({
      code: "custom",
      path: ["sale", "enabled"],
      message: "Sản phẩm có variant phải cấu hình sale trên từng variant.",
    });
  }
  const skus = value.variants.map((variant) => variant.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) {
    context.addIssue({
      code: "custom",
      path: ["variants"],
      message: "SKU variant không được trùng.",
    });
  }
});

type ProductFormInput = z.input<typeof productFormSchema>;
type ProductFormValues = z.output<typeof productFormSchema>;

const emptySale = { enabled: false, price: 0, startsAt: "", endsAt: "" };

const parseAttributes = (value: string): Record<string, string> =>
  Object.fromEntries(
    value
      .split(",")
      .map((entry) => entry.split("=", 2).map((part) => part.trim()))
      .filter((entry): entry is [string, string] => Boolean(entry[0] && entry[1])),
  );

const normalizeSale = (
  sale: ProductFormValues["sale"],
): ProductInput["sale"] =>
  sale.enabled
    ? {
        price: sale.price,
        startsAt: new Date(sale.startsAt).toISOString(),
        endsAt: new Date(sale.endsAt).toISOString(),
      }
    : null;

const toProductInput = (values: ProductFormValues): ProductInput => ({
  name: values.name,
  ...(values.slug ? { slug: values.slug } : {}),
  description: values.description,
  price: values.price,
  stock: values.stock,
  sale: normalizeSale(values.sale),
  categories: values.categories,
  tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
  isActive: values.isActive,
  variants: values.variants.map((variant) => ({
    sku: variant.sku,
    name: variant.name,
    attributes: parseAttributes(variant.attributes),
    price: variant.price,
    stock: variant.stock,
    isActive: variant.isActive,
    sale: normalizeSale(variant.sale),
  })),
});

type VariantField =
  | "sku"
  | "name"
  | "attributes"
  | "price"
  | "stock"
  | "isActive";

const variantFieldName = <TField extends VariantField>(
  index: number,
  field: TField,
): `variants.${number}.${TField}` =>
  `variants.${String(index)}.${field}` as `variants.${number}.${TField}`;

const variantSaleName = (index: number): `variants.${number}.sale` =>
  `variants.${String(index)}.sale` as `variants.${number}.sale`;

export function ProductWorkspace() {
  const categories = useQuery(categoriesQueryOptions);
  const [activeProduct, setActiveProduct] = useState<StaffProduct | null>(null);
  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      productId: "",
      name: "",
      slug: "",
      description: "",
      price: 0,
      stock: 0,
      sale: emptySale,
      categories: [],
      tags: "",
      isActive: true,
      variants: [],
    },
  });
  const variants = useFieldArray({ control: form.control, name: "variants" });
  const selectedCategories = useWatch({ control: form.control, name: "categories" });
  const isProductActive = useWatch({ control: form.control, name: "isActive" });
  const productId = useWatch({ control: form.control, name: "productId" });
  const watchedVariants = useWatch({ control: form.control, name: "variants" });

  const saveProduct = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const input = toProductInput(values);
      return values.productId
        ? updateStaffProduct({ productId: values.productId, input })
        : createStaffProduct(input);
    },
    onSuccess: (product) => {
      setActiveProduct(product);
      form.setValue("productId", product._id);
      toast.success("Đã lưu sản phẩm.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  const uploadImage = useMutation({
    mutationFn: uploadStaffProductImage,
    onSuccess: (product) => {
      setActiveProduct(product);
      toast.success("Đã tải ảnh lên.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  const deleteImage = useMutation({
    mutationFn: removeStaffProductImage,
    onSuccess: (product) => {
      setActiveProduct(product);
      toast.success("Đã xóa ảnh.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  const moveImage = (index: number, direction: -1 | 1): void => {
    if (!activeProduct) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= activeProduct.images.length) return;
    const images = [...activeProduct.images];
    [images[index], images[nextIndex]] = [images[nextIndex], images[index]];
    setActiveProduct({ ...activeProduct, images });
  };

  return (
    <section className="rounded-xl border bg-white p-5 md:p-8">
      <div className="max-w-3xl">
        <h2 className="font-heading text-2xl font-medium">Sản phẩm</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-500">
          Tạo mới hoặc nhập Mongo product ID để cập nhật. Backend chưa có staff
          catalog listing nên chưa thể cung cấp bảng chọn sản phẩm inactive.
        </p>
      </div>
      <form
        className="mt-8 space-y-8"
        onSubmit={(event) => {
          void form.handleSubmit((values) => saveProduct.mutate(values))(event);
        }}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Product ID để sửa" error={form.formState.errors.productId?.message}>
            <Input placeholder="Để trống khi tạo mới" {...form.register("productId")} />
          </Field>
          <Field label="Tên sản phẩm" error={form.formState.errors.name?.message}>
            <Input {...form.register("name")} />
          </Field>
          <Field label="Slug tùy chọn" error={form.formState.errors.slug?.message}>
            <Input {...form.register("slug")} />
          </Field>
          <Field label="Giá gốc (đơn vị nhỏ nhất)" error={form.formState.errors.price?.message}>
            <Input min={0} type="number" {...form.register("price")} />
          </Field>
          <Field label="Tồn kho base" error={form.formState.errors.stock?.message}>
            <Input min={0} type="number" {...form.register("stock")} />
          </Field>
          <Label className="flex min-h-11 items-center gap-3 self-end rounded-lg border px-4">
            <Checkbox
              checked={isProductActive}
              onCheckedChange={(checked) => form.setValue("isActive", Boolean(checked))}
            />
            Đang hoạt động
          </Label>
          <Field
            className="md:col-span-2"
            label="Mô tả"
            error={form.formState.errors.description?.message}
          >
            <Textarea className="min-h-36" {...form.register("description")} />
          </Field>
        </div>

        <SaleFields form={form} prefix="sale" title="Sale của sản phẩm base" />

        <fieldset>
          <legend className="font-medium">Danh mục</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.data?.map((category) => (
              <Label
                className="flex min-h-11 items-center gap-3 rounded-lg border px-4"
                key={category._id}
              >
                <Checkbox
                  checked={selectedCategories.includes(category._id)}
                  onCheckedChange={(checked) =>
                    form.setValue(
                      "categories",
                      checked
                        ? [...selectedCategories, category._id].slice(0, 10)
                        : selectedCategories.filter((id) => id !== category._id),
                    )
                  }
                />
                {category.name}
              </Label>
            ))}
          </div>
        </fieldset>

        <Field label="Tags" error={form.formState.errors.tags?.message}>
          <Input placeholder="running, outdoor, new" {...form.register("tags")} />
        </Field>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-medium">Variants</h3>
              <p className="mt-1 text-sm text-zinc-500">
                Attributes dùng dạng key=value, phân tách bằng dấu phẩy.
              </p>
            </div>
            <Button
              onClick={() =>
                variants.append({
                  sku: "",
                  name: "",
                  attributes: "",
                  price: 0,
                  stock: 0,
                  isActive: true,
                  sale: emptySale,
                })
              }
              type="button"
              variant="outline"
            >
              <PlusIcon /> Thêm variant
            </Button>
          </div>
          <div className="mt-5 space-y-5">
            {variants.fields.map((variant, index) => (
              <article className="rounded-xl border bg-zinc-50 p-5" key={variant.id}>
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Variant {String(index + 1)}</h4>
                  <Button
                    aria-label={`Xóa variant ${String(index + 1)}`}
                    onClick={() => variants.remove(index)}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <Field label="SKU">
                    <Input {...form.register(variantFieldName(index, "sku"))} />
                  </Field>
                  <Field label="Tên variant">
                    <Input {...form.register(variantFieldName(index, "name"))} />
                  </Field>
                  <Field label="Giá">
                    <Input
                      min={0}
                      type="number"
                      {...form.register(variantFieldName(index, "price"))}
                    />
                  </Field>
                  <Field label="Tồn kho">
                    <Input
                      min={0}
                      type="number"
                      {...form.register(variantFieldName(index, "stock"))}
                    />
                  </Field>
                  <Field className="md:col-span-2" label="Attributes">
                    <Input
                      placeholder="color=black, size=M"
                      {...form.register(variantFieldName(index, "attributes"))}
                    />
                  </Field>
                  <Label className="flex items-center gap-3">
                    <Checkbox
                      checked={watchedVariants[index]?.isActive ?? false}
                      onCheckedChange={(checked) =>
                        form.setValue(
                          variantFieldName(index, "isActive"),
                          Boolean(checked),
                        )
                      }
                    />
                    Variant đang hoạt động
                  </Label>
                </div>
                <div className="mt-5">
                  <SaleFields
                    form={form}
                    prefix={variantSaleName(index)}
                    title="Sale variant"
                  />
                </div>
              </article>
            ))}
          </div>
          <p className="mt-3 text-sm text-red-600">
            {form.formState.errors.variants?.message}
          </p>
        </section>

        <Button disabled={saveProduct.isPending} type="submit">
          {productId ? "Cập nhật sản phẩm" : "Tạo sản phẩm"}
        </Button>
      </form>

      <section className="mt-10 border-t pt-8">
        <h3 className="font-heading text-xl font-medium">Ảnh sản phẩm</h3>
        <p className="mt-2 text-sm text-zinc-500">
          JPEG, PNG, WebP hoặc AVIF, tối đa 5 MB mỗi ảnh và 12 ảnh. Thứ tự bên
          dưới là presentation cục bộ vì backend chưa có endpoint lưu reorder.
        </p>
        <Label className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium">
          <ImagePlusIcon className="size-4" />
          Tải ảnh lên
          <Input
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            disabled={!activeProduct || activeProduct.images.length >= 12}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file || !activeProduct) return;
              if (file.size > 5 * 1024 * 1024) {
                toast.error("Ảnh vượt quá 5 MB.");
                return;
              }
              uploadImage.mutate({ productId: activeProduct._id, file });
              event.target.value = "";
            }}
            type="file"
          />
        </Label>
        {!activeProduct ? (
          <p className="mt-3 text-sm text-amber-700">
            Lưu sản phẩm trước khi tải ảnh.
          </p>
        ) : null}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activeProduct?.images.map((image, index) => (
            <article className="overflow-hidden rounded-xl border" key={image.fileId}>
              <img
                alt={image.name}
                className="aspect-square w-full bg-zinc-100 object-cover"
                height={400}
                loading="lazy"
                src={buildIKUrl(image.url, { width: 400, quality: 80, format: "auto" })}
                width={400}
              />
              <div className="flex items-center justify-between gap-2 p-3">
                <span className="text-xs text-zinc-500">Vị trí {index + 1}</span>
                <div className="flex">
                  <Button
                    aria-label="Đưa ảnh lên"
                    disabled={index === 0}
                    onClick={() => moveImage(index, -1)}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    aria-label="Đưa ảnh xuống"
                    disabled={index === activeProduct.images.length - 1}
                    onClick={() => moveImage(index, 1)}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <ArrowDownIcon />
                  </Button>
                  <Button
                    aria-label="Xóa ảnh"
                    disabled={deleteImage.isPending}
                    onClick={() =>
                      deleteImage.mutate({
                        productId: activeProduct._id,
                        fileId: image.fileId,
                      })
                    }
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

function Field({
  children,
  className,
  error,
  label,
}: {
  children: ReactNode;
  className?: string;
  error?: string;
  label: string;
}) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function SaleFields({
  form,
  prefix,
  title,
}: {
  form: UseFormReturn<ProductFormInput, unknown, ProductFormValues>;
  prefix: "sale" | `variants.${number}.sale`;
  title: string;
}) {
  const enabled = useWatch({ control: form.control, name: `${prefix}.enabled` });
  return (
    <fieldset className="rounded-xl border p-5">
      <Label className="flex items-center gap-3">
        <Checkbox
          checked={enabled}
          onCheckedChange={(checked) =>
            form.setValue(`${prefix}.enabled`, Boolean(checked))
          }
        />
        {title}
      </Label>
      {enabled ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Giá sale">
            <Input min={0} type="number" {...form.register(`${prefix}.price`)} />
          </Field>
          <Field label="Bắt đầu">
            <Input type="datetime-local" {...form.register(`${prefix}.startsAt`)} />
          </Field>
          <Field label="Kết thúc">
            <Input type="datetime-local" {...form.register(`${prefix}.endsAt`)} />
          </Field>
        </div>
      ) : null}
    </fieldset>
  );
}
