import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { GuestCartMergeResult } from "@/features/cart/mergeGuestCart";

interface GuestCartConflictDialogProps {
  conflict: Extract<GuestCartMergeResult, { status: "stock-conflict" }>;
  onClose: () => void;
}

export const GuestCartConflictDialog = ({
  conflict,
  onClose,
}: GuestCartConflictDialogProps): React.ReactNode => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("cartMerge.conflictTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("cartMerge.conflictDescription")}
            {conflict.error.requestId ? (
              <span className="mt-2 block text-xs">
                {t("cartMerge.requestId", {
                  requestId: conflict.error.requestId,
                })}
              </span>
            ) : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cartMerge.dismiss")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              void navigate("/cart");
            }}
          >
            {t("cartMerge.reviewCart")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
