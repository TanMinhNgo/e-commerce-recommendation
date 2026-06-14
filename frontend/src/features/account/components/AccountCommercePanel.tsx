import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HeartIcon, MapPinIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addressesQueryOptions,
  createAddress,
  removeAddress,
  removeWishlistItem,
  updateAddress,
  updatePreferences,
  wishlistQueryOptions,
} from "@/features/account/queries/accountQueries";
import type { AccountAddress, LocalProfile } from "@/features/account/types";
import { categoriesQueryOptions } from "@/features/products/queries/productQueries";
import { queryKeys } from "@/lib/queryKeys";
import { buildIKUrl } from "@/utils/buildIKUrl";
import { formatPrice } from "@/utils/formatPrice";

const addressSchema = z.object({
  label: z.string().trim().min(1, "Nhập nhãn địa chỉ.").max(60),
  fullName: z.string().trim().min(2, "Nhập họ tên người nhận.").max(120),
  line1: z.string().trim().min(3, "Nhập địa chỉ.").max(200),
  line2: z.string().trim().max(200),
  city: z.string().trim().min(2, "Nhập thành phố.").max(100),
  state: z.string().trim().min(2, "Nhập tỉnh hoặc bang.").max(100),
  postalCode: z.string().trim().min(2, "Nhập mã bưu chính.").max(20),
  country: z.string().trim().length(2, "Dùng mã quốc gia 2 ký tự."),
  isDefault: z.boolean(),
});

type AddressValues = z.infer<typeof addressSchema>;

const emptyAddress: AddressValues = {
  label: "",
  fullName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "VN",
  isDefault: false,
};

interface AccountCommercePanelProps {
  profile: LocalProfile;
}

export function AccountCommercePanel({ profile }: AccountCommercePanelProps) {
  const queryClient = useQueryClient();
  const addresses = useQuery(addressesQueryOptions);
  const wishlist = useQuery(wishlistQueryOptions);
  const categories = useQuery(categoriesQueryOptions);
  const [editingAddress, setEditingAddress] = useState<AccountAddress | null>(null);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState(
    profile.preferences.categories,
  );
  const [tags, setTags] = useState(profile.preferences.tags.join(", "));
  const form = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: emptyAddress,
  });
  const isDefaultAddress = useWatch({
    control: form.control,
    name: "isDefault",
  });

  useEffect(() => {
    if (!addressDialogOpen) {
      return;
    }
    form.reset(editingAddress ?? emptyAddress);
  }, [addressDialogOpen, editingAddress, form]);

  const refreshAccount = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
      queryClient.invalidateQueries({ queryKey: [...queryKeys.profile, "addresses"] }),
    ]);
  };

  const saveAddress = useMutation({
    mutationFn: async (values: AddressValues) =>
      editingAddress
        ? updateAddress({ addressId: editingAddress._id, input: values })
        : createAddress(values),
    onSuccess: async () => {
      await refreshAccount();
      setAddressDialogOpen(false);
      toast.success(editingAddress ? "Đã cập nhật địa chỉ." : "Đã thêm địa chỉ.");
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteAddress = useMutation({
    mutationFn: removeAddress,
    onSuccess: async () => {
      await refreshAccount();
      toast.success("Đã xóa địa chỉ.");
    },
    onError: (error) => toast.error(error.message),
  });

  const savePreferences = useMutation({
    mutationFn: updatePreferences,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      toast.success("Đã cập nhật sở thích.");
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteWishlistItem = useMutation({
    mutationFn: removeWishlistItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [...queryKeys.profile, "wishlist"],
      });
      toast.success("Đã bỏ sản phẩm đã lưu.");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="mt-8 space-y-8">
      <section className="rounded-xl border bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-medium">Địa chỉ đã lưu</h2>
            <p className="mt-2 text-sm text-zinc-500">Tối đa 10 địa chỉ giao hàng.</p>
          </div>
          <Button
            onClick={() => {
              setEditingAddress(null);
              setAddressDialogOpen(true);
            }}
            type="button"
          >
            <PlusIcon /> Thêm địa chỉ
          </Button>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {addresses.data?.map((address) => (
            <article className="rounded-xl border p-5" key={address._id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-medium">
                    <MapPinIcon className="size-4" />
                    {address.label}
                    {address.isDefault ? (
                      <span className="rounded-full bg-black px-2 py-0.5 text-xs text-white">
                        Mặc định
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-3 text-sm font-medium">{address.fullName}</p>
                  <p className="mt-1 text-sm leading-6 text-zinc-600">
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}, {address.city},{" "}
                    {address.state} {address.postalCode}, {address.country}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    aria-label={`Sửa ${address.label}`}
                    onClick={() => {
                      setEditingAddress(address);
                      setAddressDialogOpen(true);
                    }}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    aria-label={`Xóa ${address.label}`}
                    disabled={deleteAddress.isPending}
                    onClick={() => deleteAddress.mutate(address._id)}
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
          {!addresses.isPending && addresses.data?.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-sm text-zinc-500">
              Chưa có địa chỉ nào.
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border bg-white p-6 md:p-8">
        <h2 className="font-heading text-2xl font-medium">Sở thích cá nhân</h2>
        <p className="mt-2 text-sm text-zinc-500">
          Dùng để cải thiện feed gợi ý và nội dung ưu tiên.
        </p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <fieldset>
            <legend className="text-sm font-medium">Danh mục quan tâm</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {categories.data?.map((category) => {
                const checked = selectedCategories.includes(category._id);
                return (
                  <Label
                    className="flex min-h-11 items-center gap-3 rounded-lg border px-4"
                    key={category._id}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) =>
                        setSelectedCategories((current) =>
                          next
                            ? [...current, category._id].slice(0, 10)
                            : current.filter((id) => id !== category._id),
                        )
                      }
                    />
                    {category.name}
                  </Label>
                );
              })}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="preference-tags">Tags quan tâm</Label>
            <Textarea
              className="mt-3 min-h-28"
              id="preference-tags"
              onChange={(event) => setTags(event.target.value)}
              placeholder="running, minimal, outdoor"
              value={tags}
            />
            <p className="mt-2 text-xs text-zinc-500">Phân tách bằng dấu phẩy.</p>
            <Button
              className="mt-4"
              disabled={savePreferences.isPending}
              onClick={() =>
                savePreferences.mutate({
                  categories: selectedCategories,
                  tags: tags
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean)
                    .slice(0, 30),
                })
              }
              type="button"
            >
              Lưu sở thích
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-6 md:p-8">
        <div className="flex items-center gap-3">
          <HeartIcon className="size-5" />
          <h2 className="font-heading text-2xl font-medium">Sản phẩm đã lưu</h2>
        </div>
        <div className="mt-6 divide-y">
          {wishlist.data?.map((product) => (
            <article
              className="grid gap-4 py-5 first:pt-0 sm:grid-cols-[5rem_1fr_auto] sm:items-center"
              key={product._id}
            >
              <img
                alt=""
                className="aspect-square w-20 rounded-lg bg-zinc-100 object-cover"
                height={160}
                loading="lazy"
                src={buildIKUrl(product.images[0]?.url, {
                  width: 160,
                  quality: 80,
                  format: "auto",
                })}
                width={160}
              />
              <div>
                <Link className="font-medium hover:underline" to={`/products/${product.slug}`}>
                  {product.name}
                </Link>
                <p className="mt-1 text-sm text-zinc-500">
                  {formatPrice(product.effectivePrice ?? product.price)}
                </p>
              </div>
              <Button
                disabled={deleteWishlistItem.isPending}
                onClick={() => deleteWishlistItem.mutate(product._id)}
                type="button"
                variant="outline"
              >
                Bỏ lưu
              </Button>
            </article>
          ))}
          {!wishlist.isPending && wishlist.data?.length === 0 ? (
            <p className="py-8 text-sm text-zinc-500">
              Chưa có sản phẩm đã lưu. Dùng nút trái tim trên sản phẩm để thêm.
            </p>
          ) : null}
        </div>
      </section>

      <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ"}
            </DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              void form.handleSubmit((values) => saveAddress.mutate(values))(event);
            }}
          >
            {[
              ["label", "Nhãn địa chỉ"],
              ["fullName", "Họ tên"],
              ["line1", "Địa chỉ"],
              ["line2", "Địa chỉ bổ sung"],
              ["city", "Thành phố"],
              ["state", "Tỉnh / bang"],
              ["postalCode", "Mã bưu chính"],
              ["country", "Mã quốc gia"],
            ].map(([name, label]) => (
              <div key={name}>
                <Label htmlFor={`address-${name}`}>{label}</Label>
                <Input
                  className="mt-2"
                  id={`address-${name}`}
                  {...form.register(name as keyof AddressValues)}
                />
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors[name as keyof AddressValues]?.message}
                </p>
              </div>
            ))}
            <Label className="flex items-center gap-3 sm:col-span-2">
              <Checkbox
                checked={isDefaultAddress}
                onCheckedChange={(checked) =>
                  form.setValue("isDefault", Boolean(checked))
                }
              />
              Đặt làm địa chỉ mặc định
            </Label>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <Button
                onClick={() => setAddressDialogOpen(false)}
                type="button"
                variant="outline"
              >
                Hủy
              </Button>
              <Button disabled={saveAddress.isPending} type="submit">
                {editingAddress ? "Lưu thay đổi" : "Thêm địa chỉ"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
