import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, ArrowRightIcon, LockKeyholeIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCart } from "@/features/cart/hooks/useCart";
import { QuoteSummary } from "@/features/checkout/components/QuoteSummary";
import { StepIndicator } from "@/features/checkout/components/StepIndicator";
import {
  checkoutQuoteQueryOptions,
  createCheckout,
} from "@/features/checkout/queries/checkoutQueries";
import { useCheckoutStore } from "@/features/checkout/store/useCheckoutStore";
import type { ShippingAddress } from "@/features/checkout/types";
import { ApiError } from "@/lib/apiError";

const addressSchema = z.object({
  email: z.email("Email không hợp lệ."),
  fullName: z.string().trim().min(2, "Nhập họ tên người nhận."),
  line1: z.string().trim().min(3, "Nhập địa chỉ giao hàng."),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Nhập thành phố."),
  state: z.string().trim().min(2, "Nhập bang hoặc tỉnh."),
  postalCode: z.string().trim().min(2, "Nhập mã bưu chính."),
  country: z.string().trim().length(2, "Dùng mã quốc gia gồm 2 ký tự."),
});

type AddressForm = z.infer<typeof addressSchema>;

const checkoutError = (error: Error): string => {
  if (!(error instanceof ApiError)) return error.message;
  const messages: Record<string, string> = {
    CART_EMPTY: "Giỏ hàng đang trống.",
    INSUFFICIENT_STOCK: "Một sản phẩm không còn đủ tồn kho. Vui lòng kiểm tra giỏ hàng.",
    COUPON_INVALID: "Voucher không hợp lệ hoặc đã hết hạn.",
    VOUCHER_NOT_APPLICABLE: "Voucher không áp dụng cho các sản phẩm trong giỏ.",
    COUPON_MINIMUM_NOT_MET: "Đơn hàng chưa đạt giá trị tối thiểu của voucher.",
    CHECKOUT_SESSION_EXPIRED: "Phiên Stripe đã hết hạn. Hãy bắt đầu một lần thanh toán mới.",
  };
  return messages[error.code] ?? error.message;
};

export function CheckoutPage() {
  const navigate = useNavigate();
  const cart = useCart();
  const {
    currentStep,
    email,
    idempotencyKey,
    reset,
    shippingAddress,
    updateDraft,
    voucherCode,
  } = useCheckoutStore();
  const quote = useQuery({
    ...checkoutQuoteQueryOptions(voucherCode),
    enabled: currentStep >= 1 && Boolean(cart.data?.items.length),
    retry: false,
  });
  const checkout = useMutation({
    mutationFn: createCheckout,
    onError: (error) => toast.error(checkoutError(error)),
    onSuccess: (result) => {
      if (!result.checkoutUrl) {
        toast.error("Stripe chưa trả về URL thanh toán.");
        return;
      }
      sessionStorage.setItem("shoppy.last-checkout-order", result.orderId);
      window.location.assign(result.checkoutUrl);
    },
  });
  const form = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      email,
      ...shippingAddress,
    },
  });

  const saveAddress = (values: AddressForm): void => {
    const address: ShippingAddress = {
      fullName: values.fullName,
      line1: values.line1,
      ...(values.line2 ? { line2: values.line2 } : {}),
      city: values.city,
      state: values.state,
      postalCode: values.postalCode,
      country: values.country.toUpperCase(),
    };
    updateDraft({ email: values.email, shippingAddress: address, currentStep: 1 });
  };

  if (!cart.isPending && (!cart.data || cart.data.items.length === 0)) {
    return (
      <StorefrontShell>
        <main className="bg-white px-6 py-24 text-center text-black">
          <h1 className="font-display text-display-lg">Giỏ hàng đang trống.</h1>
          <Button asChild className="mt-8">
            <Link to="/products">Quay lại mua sắm</Link>
          </Button>
        </main>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-12 text-black md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12">
            <p className="text-sm text-zinc-500">Thanh toán bảo mật qua Stripe</p>
            <h1 className="font-display text-display-lg mt-3">Hoàn tất đơn hàng.</h1>
          </div>
          <StepIndicator currentStep={currentStep} />
          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
            <section>
              {currentStep === 0 ? (
                <form
                  className="rounded-xl border p-6 md:p-8"
                  onSubmit={(event) => void form.handleSubmit(saveAddress)(event)}
                >
                  <h2 className="font-heading text-2xl font-medium">
                    Liên hệ và địa chỉ
                  </h2>
                  <FieldGroup className="mt-7">
                    {[
                      ["email", "Email", "email"],
                      ["fullName", "Họ tên", "text"],
                      ["line1", "Địa chỉ", "text"],
                      ["line2", "Căn hộ, tầng (không bắt buộc)", "text"],
                      ["city", "Thành phố", "text"],
                      ["state", "Bang / Tỉnh", "text"],
                      ["postalCode", "Mã bưu chính", "text"],
                      ["country", "Mã quốc gia", "text"],
                    ].map(([name, label, type]) => {
                      const fieldName = name as keyof AddressForm;
                      return (
                        <Field key={name}>
                          <FieldLabel htmlFor={name}>{label}</FieldLabel>
                          <Input id={name} type={type} {...form.register(fieldName)} />
                          <FieldError errors={[form.formState.errors[fieldName]]} />
                        </Field>
                      );
                    })}
                  </FieldGroup>
                  <Button className="mt-8" size="lg" type="submit">
                    Xem báo giá
                    <ArrowRightIcon />
                  </Button>
                </form>
              ) : null}
              {currentStep === 1 ? (
                <div className="rounded-xl border p-6 md:p-8">
                  <h2 className="font-heading text-2xl font-medium">
                    Voucher và báo giá
                  </h2>
                  <p className="mt-2 text-zinc-600">
                    Voucher được xác thực và tính lại bởi máy chủ.
                  </p>
                  <div className="mt-7 flex gap-3">
                    <Input
                      defaultValue={voucherCode}
                      id="voucher"
                      onChange={(event) =>
                        updateDraft({ voucherCode: event.target.value.trim().toUpperCase() })
                      }
                      placeholder="Mã voucher"
                    />
                    <Button onClick={() => void quote.refetch()} variant="outline">
                      Áp dụng
                    </Button>
                  </div>
                  {quote.isError ? (
                    <p className="mt-3 text-sm text-red-600">
                      {checkoutError(quote.error)}
                    </p>
                  ) : null}
                  <div className="mt-8 flex gap-3">
                    <Button onClick={() => updateDraft({ currentStep: 0 })} variant="outline">
                      <ArrowLeftIcon />
                      Quay lại
                    </Button>
                    <Button
                      disabled={!quote.data}
                      onClick={() => updateDraft({ currentStep: 2 })}
                    >
                      Xác nhận thông tin
                      <ArrowRightIcon />
                    </Button>
                  </div>
                </div>
              ) : null}
              {currentStep === 2 ? (
                <div className="rounded-xl border p-6 md:p-8">
                  <h2 className="font-heading text-2xl font-medium">
                    Xác nhận và đến Stripe
                  </h2>
                  <dl className="mt-7 grid gap-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-zinc-500">Email</dt>
                      <dd className="mt-1 font-medium">{email}</dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Người nhận</dt>
                      <dd className="mt-1 font-medium">{shippingAddress.fullName}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-zinc-500">Địa chỉ giao hàng</dt>
                      <dd className="mt-1 font-medium">
                        {shippingAddress.line1}
                        {shippingAddress.line2 ? `, ${shippingAddress.line2}` : ""},{" "}
                        {shippingAddress.city}, {shippingAddress.state}{" "}
                        {shippingAddress.postalCode}, {shippingAddress.country}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-8 rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">
                    <LockKeyholeIcon className="mr-2 inline size-4" />
                    Thông tin thanh toán được nhập trên trang Stripe Checkout.
                  </div>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Button onClick={() => updateDraft({ currentStep: 1 })} variant="outline">
                      <ArrowLeftIcon />
                      Quay lại
                    </Button>
                    <Button
                      disabled={!quote.data || checkout.isPending}
                      onClick={() =>
                        checkout.mutate({
                          email,
                          shippingAddress,
                          voucherCode,
                          idempotencyKey,
                        })
                      }
                      size="lg"
                    >
                      {checkout.isPending ? "Đang mở Stripe..." : "Thanh toán với Stripe"}
                    </Button>
                    <Button
                      onClick={() => {
                        reset();
                        void navigate("/cart");
                      }}
                      variant="ghost"
                    >
                      Hủy lần thanh toán
                    </Button>
                  </div>
                </div>
              ) : null}
            </section>
            <div>
              {quote.data ? (
                <QuoteSummary quote={quote.data} />
              ) : (
                <aside className="rounded-xl bg-canvas-cream p-6 text-sm text-zinc-600">
                  Báo giá chi tiết sẽ xuất hiện sau khi bạn nhập thông tin giao hàng.
                </aside>
              )}
            </div>
          </div>
        </div>
      </main>
    </StorefrontShell>
  );
}
