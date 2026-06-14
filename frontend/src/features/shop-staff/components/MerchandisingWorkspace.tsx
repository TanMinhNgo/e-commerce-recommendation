import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { categoriesQueryOptions } from "@/features/products/queries/productQueries";
import {
  createStaffCategory,
  createStaffVoucher,
} from "@/features/shop-staff/queries/shopStaffQueries";
import { queryKeys } from "@/lib/queryKeys";
import { getStaffErrorMessage } from "@/features/shop-staff/utils/staffError";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Mongo ID không hợp lệ.");

const categorySchema = z.object({
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(100),
  slug: z.string().trim().max(120),
  parentId: z.string(),
});

const voucherSchema = z.object({
  code: z.string().trim().min(3, "Mã cần ít nhất 3 ký tự.").max(40),
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(160),
  description: z.string().trim().max(1000),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.coerce.number().int().positive("Mức giảm phải lớn hơn 0."),
  scope: z.enum(["order", "products", "categories"]),
  scopeIds: z.string(),
  minOrderAmount: z.coerce.number().int().nonnegative(),
  maxDiscountAmount: z.string(),
  maxUses: z.string(),
  startsAt: z.string().min(1, "Chọn thời gian bắt đầu."),
  expiresAt: z.string().min(1, "Chọn thời gian kết thúc."),
  isActive: z.boolean(),
}).superRefine((value, context) => {
  if (value.discountType === "percent" && value.discountValue > 100) {
    context.addIssue({
      code: "custom",
      path: ["discountValue"],
      message: "Giảm phần trăm không được vượt quá 100.",
    });
  }
  if (new Date(value.expiresAt) <= new Date(value.startsAt)) {
    context.addIssue({
      code: "custom",
      path: ["expiresAt"],
      message: "Thời gian kết thúc phải sau thời gian bắt đầu.",
    });
  }
  if (value.scope !== "order") {
    const ids = value.scopeIds.split(",").map((id) => id.trim()).filter(Boolean);
    if (ids.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["scopeIds"],
        message: "Nhập ít nhất một ID cho phạm vi đã chọn.",
      });
    }
    ids.forEach((id) => {
      if (!objectId.safeParse(id).success) {
        context.addIssue({
          code: "custom",
          path: ["scopeIds"],
          message: "Danh sách chứa Mongo ID không hợp lệ.",
        });
      }
    });
  }
});

type CategoryValues = z.infer<typeof categorySchema>;
type VoucherInputValues = z.input<typeof voucherSchema>;
type VoucherValues = z.output<typeof voucherSchema>;

const nullablePositiveInteger = (value: string): number | null =>
  value.trim() ? Number(value) : null;

export function MerchandisingWorkspace() {
  const queryClient = useQueryClient();
  const categories = useQuery(categoriesQueryOptions);
  const categoryForm = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", slug: "", parentId: "" },
  });
  const voucherForm = useForm<VoucherInputValues, unknown, VoucherValues>({
    resolver: zodResolver(voucherSchema),
    defaultValues: {
      code: "",
      name: "",
      description: "",
      discountType: "percent",
      discountValue: 10,
      scope: "order",
      scopeIds: "",
      minOrderAmount: 0,
      maxDiscountAmount: "",
      maxUses: "",
      startsAt: "",
      expiresAt: "",
      isActive: true,
    },
  });
  const categoryParentId = useWatch({
    control: categoryForm.control,
    name: "parentId",
  });
  const scope = useWatch({ control: voucherForm.control, name: "scope" });
  const discountType = useWatch({
    control: voucherForm.control,
    name: "discountType",
  });
  const isVoucherActive = useWatch({
    control: voucherForm.control,
    name: "isActive",
  });

  const categoryMutation = useMutation({
    mutationFn: (values: CategoryValues) =>
      createStaffCategory({
        name: values.name,
        ...(values.slug ? { slug: values.slug } : {}),
        parentId: values.parentId || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      categoryForm.reset();
      toast.success("Đã tạo danh mục.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  const voucherMutation = useMutation({
    mutationFn: (values: VoucherValues) => {
      const ids = values.scopeIds.split(",").map((id) => id.trim()).filter(Boolean);
      return createStaffVoucher({
        code: values.code,
        name: values.name,
        description: values.description,
        discountType: values.discountType,
        discountValue: values.discountValue,
        scope: values.scope,
        productIds: values.scope === "products" ? ids : [],
        categoryIds: values.scope === "categories" ? ids : [],
        minOrderAmount: values.minOrderAmount,
        maxDiscountAmount: nullablePositiveInteger(values.maxDiscountAmount),
        maxUses: nullablePositiveInteger(values.maxUses),
        startsAt: new Date(values.startsAt).toISOString(),
        expiresAt: new Date(values.expiresAt).toISOString(),
        isActive: values.isActive,
      });
    },
    onSuccess: () => {
      voucherForm.reset();
      toast.success("Đã tạo voucher.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-xl border bg-white p-5 md:p-8">
        <h2 className="font-heading text-2xl font-medium">Tạo danh mục</h2>
        <p className="mt-2 text-sm text-zinc-500">
          Backend hiện chỉ hỗ trợ tạo; update và delete vẫn đang bị chặn.
        </p>
        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            void categoryForm.handleSubmit((values) =>
              categoryMutation.mutate(values),
            )(event);
          }}
        >
          <FormField
            error={categoryForm.formState.errors.name?.message}
            label="Tên danh mục"
          >
            <Input {...categoryForm.register("name")} />
          </FormField>
          <FormField label="Slug tùy chọn">
            <Input {...categoryForm.register("slug")} />
          </FormField>
          <FormField label="Danh mục cha">
            <Select
              onValueChange={(value) =>
                categoryForm.setValue("parentId", value === "root" ? "" : value)
              }
              value={categoryParentId || "root"}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="root">Không có</SelectItem>
                {categories.data?.map((category) => (
                  <SelectItem key={category._id} value={category._id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <Button disabled={categoryMutation.isPending} type="submit">
            Tạo danh mục
          </Button>
        </form>
      </section>

      <section className="rounded-xl border bg-white p-5 md:p-8">
        <h2 className="font-heading text-2xl font-medium">Tạo voucher</h2>
        <p className="mt-2 text-sm text-zinc-500">
          Hỗ trợ phạm vi toàn đơn, product IDs hoặc category IDs.
        </p>
        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            void voucherForm.handleSubmit((values) =>
              voucherMutation.mutate(values),
            )(event);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField error={voucherForm.formState.errors.code?.message} label="Mã">
              <Input className="uppercase" {...voucherForm.register("code")} />
            </FormField>
            <FormField error={voucherForm.formState.errors.name?.message} label="Tên">
              <Input {...voucherForm.register("name")} />
            </FormField>
          </div>
          <FormField label="Mô tả">
            <Textarea {...voucherForm.register("description")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Loại giảm">
              <Select
                onValueChange={(value: "percent" | "fixed") =>
                  voucherForm.setValue("discountType", value)
                }
                value={discountType}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Phần trăm</SelectItem>
                  <SelectItem value="fixed">Số tiền cố định</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              error={voucherForm.formState.errors.discountValue?.message}
              label="Mức giảm"
            >
              <Input min={1} type="number" {...voucherForm.register("discountValue")} />
            </FormField>
          </div>
          <FormField label="Phạm vi">
            <Select
              onValueChange={(value: "order" | "products" | "categories") =>
                voucherForm.setValue("scope", value)
              }
              value={scope}
            >
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="order">Toàn đơn</SelectItem>
                <SelectItem value="products">Sản phẩm</SelectItem>
                <SelectItem value="categories">Danh mục</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          {scope !== "order" ? (
            <FormField
              error={voucherForm.formState.errors.scopeIds?.message}
              label={scope === "products" ? "Product IDs" : "Category IDs"}
            >
              <Textarea
                placeholder="507f1f77bcf86cd799439011, ..."
                {...voucherForm.register("scopeIds")}
              />
            </FormField>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Đơn tối thiểu">
              <Input min={0} type="number" {...voucherForm.register("minOrderAmount")} />
            </FormField>
            <FormField label="Giảm tối đa">
              <Input min={1} placeholder="Không giới hạn" type="number" {...voucherForm.register("maxDiscountAmount")} />
            </FormField>
            <FormField label="Lượt dùng tối đa">
              <Input min={1} placeholder="Không giới hạn" type="number" {...voucherForm.register("maxUses")} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Bắt đầu">
              <Input type="datetime-local" {...voucherForm.register("startsAt")} />
            </FormField>
            <FormField
              error={voucherForm.formState.errors.expiresAt?.message}
              label="Kết thúc"
            >
              <Input type="datetime-local" {...voucherForm.register("expiresAt")} />
            </FormField>
          </div>
          <Label className="flex items-center gap-3">
            <Checkbox
              checked={isVoucherActive}
              onCheckedChange={(checked) =>
                voucherForm.setValue("isActive", Boolean(checked))
              }
            />
            Kích hoạt ngay
          </Label>
          <Button disabled={voucherMutation.isPending} type="submit">
            Tạo voucher
          </Button>
        </form>
      </section>
    </div>
  );
}

function FormField({
  children,
  error,
  label,
}: {
  children: ReactNode;
  error?: string;
  label: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
