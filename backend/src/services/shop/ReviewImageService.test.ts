import { describe, expect, it, vi } from "vitest";
import { Review } from "../../models/shop/Review.js";
import { ReviewImageService } from "./ReviewImageService.js";

const file = {
  buffer: Buffer.from("image"),
  originalname: "feedback.png",
  mimetype: "image/png",
} as Express.Multer.File;

describe("ReviewImageService", () => {
  it("uploads an image and appends owned metadata to the review", async () => {
    const exec = vi.fn().mockResolvedValue({ _id: "review-1", images: [] });
    const findOneAndUpdate = vi.fn().mockResolvedValue({ _id: "review-1" });
    const reviewModel = {
      findOne: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ exec }) }),
      findOneAndUpdate,
    } as unknown as typeof Review;
    const upload = vi.fn().mockResolvedValue({
      fileId: "file-1",
      name: "feedback_unique.png",
      url: "https://ik.example/feedback.png",
    });
    const service = new ReviewImageService(
      reviewModel,
      () => ({ files: { upload, delete: vi.fn() } }),
    );

    await service.upload("507f1f77bcf86cd799439011", "user-1", file);

    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({
        folder: expect.stringContaining("/review-1"),
        tags: expect.arrayContaining(["review", "review-1"]),
      }),
    );
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: "review-1", userId: "user-1" }),
      {
        $push: {
          images: expect.objectContaining({
            fileId: "file-1",
            url: "https://ik.example/feedback.png",
          }),
        },
      },
      expect.any(Object),
    );
  });

  it("deletes the remote upload when persisting metadata fails", async () => {
    const exec = vi.fn().mockResolvedValue({ _id: "review-1", images: [] });
    const reviewModel = {
      findOne: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ exec }) }),
      findOneAndUpdate: vi.fn().mockRejectedValue(new Error("database failed")),
    } as unknown as typeof Review;
    const remove = vi.fn().mockResolvedValue(undefined);
    const service = new ReviewImageService(
      reviewModel,
      () => ({
        files: {
          upload: vi.fn().mockResolvedValue({
            fileId: "file-1",
            name: "feedback.png",
            url: "https://ik.example/feedback.png",
          }),
          delete: remove,
        },
      }),
    );

    await expect(
      service.upload("507f1f77bcf86cd799439011", "user-1", file),
    ).rejects.toThrow("database failed");
    expect(remove).toHaveBeenCalledWith("file-1");
  });
});
