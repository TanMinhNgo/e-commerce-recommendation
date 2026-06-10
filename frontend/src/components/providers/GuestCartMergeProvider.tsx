import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  mergeGuestCartAfterSignIn,
  type GuestCartMergeResult,
} from "@/features/cart/mergeGuestCart";

const GuestCartConflictDialog = lazy(async () => {
  const module = await import("@/components/feedback/GuestCartConflictDialog");
  return { default: module.GuestCartConflictDialog };
});

export const GuestCartMergeProvider = (): React.ReactNode => {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [conflict, setConflict] = useState<
    Extract<GuestCartMergeResult, { status: "stock-conflict" }> | undefined
  >();

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) {
      return;
    }

    let active = true;
    void mergeGuestCartAfterSignIn({
      userId,
      getToken,
      queryClient,
    })
      .then((result) => {
        if (active && result.status === "stock-conflict") {
          setConflict(result);
        }
      })
      .catch(() => {
        if (active) {
          toast.error(t("cartMerge.error"));
        }
      });

    return () => {
      active = false;
    };
  }, [getToken, isLoaded, isSignedIn, queryClient, t, userId]);

  return conflict ? (
    <Suspense fallback={null}>
      <GuestCartConflictDialog
        conflict={conflict}
        onClose={() => setConflict(undefined)}
      />
    </Suspense>
  ) : null;
};
