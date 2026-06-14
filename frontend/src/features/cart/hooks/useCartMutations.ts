import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Cart } from "@/features/cart/types";
import { emptyCart } from "@/features/cart/types";
import { getCartErrorMessage } from "@/features/cart/utils/cartErrors";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import { useGuestCartStore } from "@/store/useGuestCartStore";

interface AddCartItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

interface UpdateCartItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

interface MutationContext {
  previous?: Cart;
}

const updateOptimisticQuantity = (
  cart: Cart | undefined,
  input: UpdateCartItem,
): Cart | undefined => {
  if (!cart) return cart;
  const items =
    input.quantity === 0
      ? cart.items.filter(
          (item) =>
            !(item.productId === input.productId && item.variantId === input.variantId),
        )
      : cart.items.map((item) =>
          item.productId === input.productId && item.variantId === input.variantId
            ? {
                ...item,
                quantity: input.quantity,
                lineTotal: item.unitPrice * input.quantity,
              }
            : item,
        );
  return {
    ...cart,
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.lineTotal, 0),
  };
};

export const useCartMutations = () => {
  const queryClient = useQueryClient();
  const setOptimisticItemCount = useGuestCartStore(
    (state) => state.setOptimisticItemCount,
  );

  const snapshot = async (): Promise<MutationContext> => {
    await queryClient.cancelQueries({ queryKey: queryKeys.cart });
    return { previous: queryClient.getQueryData<Cart>(queryKeys.cart) };
  };

  const restore = (context?: MutationContext): void => {
    if (context?.previous) {
      queryClient.setQueryData(queryKeys.cart, context.previous);
      setOptimisticItemCount(context.previous.itemCount);
    }
  };

  const settle = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.cart }),
      queryClient.invalidateQueries({ queryKey: queryKeys.recommendations }),
    ]);
  };

  const add = useMutation<Cart, Error, AddCartItem, MutationContext>({
    mutationFn: async (input) =>
      (
        await apiClient.request<Cart>("cart/items", {
          method: "POST",
          json: input,
        })
      ).data,
    onMutate: async (input) => {
      const context = await snapshot();
      setOptimisticItemCount(
        (context.previous?.itemCount ?? 0) + input.quantity,
      );
      return context;
    },
    onError: (error, _input, context) => {
      restore(context);
      toast.error(getCartErrorMessage(error));
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      setOptimisticItemCount(cart.itemCount);
      toast.success("Đã thêm sản phẩm vào giỏ hàng.");
    },
    onSettled: settle,
  });

  const update = useMutation<Cart, Error, UpdateCartItem, MutationContext>({
    mutationFn: async ({ productId, variantId, quantity }) =>
      (
        await apiClient.request<Cart>(`cart/items/${productId}`, {
          method: "PATCH",
          json: { ...(variantId ? { variantId } : {}), quantity },
        })
      ).data,
    onMutate: async (input) => {
      const context = await snapshot();
      const optimistic = updateOptimisticQuantity(context.previous, input);
      if (optimistic) {
        queryClient.setQueryData(queryKeys.cart, optimistic);
        setOptimisticItemCount(optimistic.itemCount);
      }
      return context;
    },
    onError: (error, _input, context) => {
      restore(context);
      toast.error(getCartErrorMessage(error));
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      setOptimisticItemCount(cart.itemCount);
    },
    onSettled: settle,
  });

  const clear = useMutation<{ cleared: boolean }, Error, undefined, MutationContext>({
    mutationFn: async () =>
      (
        await apiClient.request<{ cleared: boolean }>("cart", {
          method: "DELETE",
        })
      ).data,
    onMutate: async () => {
      const context = await snapshot();
      queryClient.setQueryData(queryKeys.cart, emptyCart());
      setOptimisticItemCount(0);
      return context;
    },
    onError: (error, _input, context) => {
      restore(context);
      toast.error(getCartErrorMessage(error));
    },
    onSettled: settle,
  });

  return {
    add,
    clear,
    remove: (input: Omit<UpdateCartItem, "quantity">) =>
      update.mutate({ ...input, quantity: 0 }),
    update,
  };
};

export const useAddToCart = () => useCartMutations().add;
