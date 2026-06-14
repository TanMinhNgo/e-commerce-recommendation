import { useAuth } from "@clerk/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useReviewMutations } from "@/features/reviews/hooks/useReviewMutations";
import type { Review } from "@/features/reviews/types";
import { validateReviewFiles } from "@/features/reviews/utils/reviewFiles";
import { buildIKUrl } from "@/utils/buildIKUrl";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1, "Hãy chia sẻ trải nghiệm của bạn.").max(2000),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

interface ReviewFormProps {
  ownReview?: Review;
  productId: string;
}

const AuthenticatedReviewForm = ({
  ownReview,
  productId,
}: ReviewFormProps) => {
  const mutations = useReviewMutations(productId);
  const [files, setFiles] = useState<File[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: ownReview?.rating ?? 5,
      body: ownReview?.body ?? "",
    },
  });

  const submit = async (values: ReviewFormValues): Promise<void> => {
    const save = ownReview ? mutations.update : mutations.create;
    await save.mutateAsync(values);
    for (const file of files) {
      await mutations.uploadImage.mutateAsync(file);
    }
    setFiles([]);
  };

  const busy =
    mutations.create.isPending ||
    mutations.update.isPending ||
    mutations.uploadImage.isPending;

  return (
    <section className="rounded-xl bg-canvas-cream p-6 md:p-8">
      <h3 className="font-heading text-xl font-medium">
        {ownReview ? "Cập nhật đánh giá của bạn" : "Viết đánh giá"}
      </h3>
      <form
        className="mt-6"
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="review-rating">Mức đánh giá</FieldLabel>
            <select
              className="h-11 rounded-lg border bg-white px-3"
              id="review-rating"
              {...form.register("rating", { valueAsNumber: true })}
            >
              <option value={5}>5 sao</option>
              <option value={4}>4 sao</option>
              <option value={3}>3 sao</option>
              <option value={2}>2 sao</option>
              <option value={1}>1 sao</option>
            </select>
            <FieldError errors={[form.formState.errors.rating]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="review-body">Trải nghiệm của bạn</FieldLabel>
            <Textarea
              id="review-body"
              maxLength={2000}
              placeholder="Chất lượng, kích thước, trải nghiệm sử dụng..."
              rows={5}
              {...form.register("body")}
            />
            <FieldError errors={[form.formState.errors.body]} />
          </Field>
        </FieldGroup>
        {ownReview?.images.length ? (
          <div className="mt-5">
            <p className="text-sm font-medium">Ảnh hiện tại</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {ownReview.images.map((image) => (
                <div className="relative" key={image.fileId}>
                  <img
                    alt={image.name}
                    className="size-20 rounded-lg object-cover"
                    height={400}
                    loading="lazy"
                    src={buildIKUrl(image.thumbnailUrl ?? image.url, {
                      width: 400,
                      quality: 80,
                      format: "auto",
                    })}
                    width={400}
                  />
                  <Button
                    aria-label={`Xóa ảnh ${image.name}`}
                    className="absolute -top-2 -right-2 bg-white shadow"
                    disabled={mutations.removeImage.isPending}
                    onClick={() => mutations.removeImage.mutate(image.fileId)}
                    size="icon-xs"
                    type="button"
                    variant="outline"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-5">
          <label
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border bg-white px-5 text-sm font-medium hover:bg-zinc-50"
            htmlFor="review-images"
          >
            <ImagePlusIcon className="size-4" />
            Thêm ảnh
          </label>
          <input
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            id="review-images"
            multiple
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              const result = validateReviewFiles(
                selected,
                (ownReview?.images.length ?? 0) + files.length,
              );
              if (result.error) {
                toast.error(result.error);
                event.target.value = "";
                return;
              }
              setFiles((current) => [...current, ...result.accepted]);
              event.target.value = "";
            }}
            type="file"
          />
          {files.length > 0 ? (
            <div className="mt-3 space-y-2 text-sm">
              {files.map((file) => (
                <div
                  className="flex items-center justify-between rounded-lg border bg-white px-3 py-2"
                  key={`${file.name}:${String(file.lastModified)}`}
                >
                  <span className="truncate">{file.name}</span>
                  <Button
                    aria-label={`Bỏ ảnh ${file.name}`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((candidate) => candidate !== file),
                      )
                    }
                    size="icon-xs"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
          <p className="mt-2 text-xs text-zinc-500">
            JPEG, PNG, WebP hoặc AVIF. Tối đa 5 MB mỗi ảnh và 6 ảnh mỗi đánh giá.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button disabled={busy} type="submit">
            {busy
              ? "Đang lưu..."
              : ownReview
                ? "Cập nhật đánh giá"
                : "Đăng đánh giá"}
          </Button>
          {ownReview ? (
            <Button
              disabled={mutations.remove.isPending}
              onClick={() => setConfirmOpen(true)}
              type="button"
              variant="destructive"
            >
              Xóa đánh giá
            </Button>
          ) : null}
        </div>
      </form>
      <ConfirmDialog
        cancelLabel="Giữ lại"
        confirmLabel="Xóa đánh giá"
        description="Đánh giá và toàn bộ ảnh thuộc đánh giá sẽ bị xóa."
        onConfirm={() => mutations.remove.mutate()}
        onOpenChange={setConfirmOpen}
        open={confirmOpen}
        title="Xóa đánh giá của bạn?"
      />
    </section>
  );
};

export const ReviewForm = (props: ReviewFormProps) => {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <div className="h-48 animate-pulse rounded-xl bg-canvas-cream" />;
  }

  if (isSignedIn) {
    return (
      <AuthenticatedReviewForm
        key={props.ownReview?._id ?? "new-review"}
        {...props}
      />
    );
  }

  return (
    <section className="rounded-xl bg-canvas-cream p-6 md:p-8">
      <h3 className="font-heading text-xl font-medium">Chia sẻ trải nghiệm</h3>
      <p className="mt-2 text-zinc-600">
        Đăng nhập để viết và quản lý đánh giá của riêng bạn.
      </p>
      <Button asChild className="mt-5">
        <Link to="/sign-in">Đăng nhập để đánh giá</Link>
      </Button>
    </section>
  );
};
