import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { cartQueryOptions } from "@/features/cart/queries/cartQueries";
import { useGuestCartStore } from "@/store/useGuestCartStore";

export const useCart = () => {
  const query = useQuery(cartQueryOptions);
  const setOptimisticItemCount = useGuestCartStore(
    (state) => state.setOptimisticItemCount,
  );

  useEffect(() => {
    if (query.data) {
      setOptimisticItemCount(query.data.itemCount);
    }
  }, [query.data, setOptimisticItemCount]);

  return query;
};
