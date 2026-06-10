import { toFile } from "@imagekit/nodejs";
import { env } from "../../config/env.js";
import { getImageKit } from "../../lib/imagekit.js";
import { Review } from "../../models/shop/Review.js";
import { AppError } from "../../utils/AppError.js";
import type { ProductImageAsset } from "./ProductImageService.js";

interface ImageKitClient {
  files: {
    upload(input: {
      file: Awaited<ReturnType<typeof toFile>>;
      fileName: string;
      folder: string;
      useUniqueFileName: boolean;
      tags: string[];
    }): Promise<{
      fileId?: string;
      name?: string;
      url?: string;
      thumbnailUrl?: string;
      width?: number;
      height?: number;
    }>;
    delete(fileId: string): Promise<void>;
  };
}

export class ReviewImageService {
  public constructor(
    private readonly reviewModel = Review,
    private readonly imageKitFactory: () => ImageKitClient = getImageKit,
  ) {}

  public async upload(
    productId: string,
    userId: string,
    file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new AppError(400, "REVIEW_IMAGE_REQUIRED", "Review image file is required");
    }
    const review = await this.reviewModel
      .findOne({ productId, userId })
      .select("_id images")
      .exec();
    if (!review) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Create your review before uploading images");
    }
    if (review.images.length >= 6) {
      throw new AppError(409, "REVIEW_IMAGE_LIMIT", "A review can have at most 6 images");
    }

    const imageKit = this.imageKitFactory();
    const upload = await imageKit.files.upload({
      file: await toFile(file.buffer, file.originalname, { type: file.mimetype }),
      fileName: file.originalname,
      folder: `${env.IMAGEKIT_REVIEW_FOLDER}/${review._id}`,
      useUniqueFileName: true,
      tags: ["review", String(review._id), productId],
    });
    let asset: ProductImageAsset;
    try {
      asset = this.toAsset(upload);
    } catch (error) {
      if (upload.fileId) {
        await imageKit.files.delete(upload.fileId).catch(() => undefined);
      }
      throw error;
    }

    try {
      const updated = await this.reviewModel.findOneAndUpdate(
        { _id: review._id, userId, "images.5": { $exists: false } },
        { $push: { images: asset } },
        { new: true, runValidators: true },
      );
      if (!updated) {
        throw new AppError(409, "REVIEW_IMAGE_LIMIT", "A review can have at most 6 images");
      }
      return updated;
    } catch (error) {
      await imageKit.files.delete(asset.fileId).catch(() => undefined);
      throw error;
    }
  }

  public async remove(productId: string, userId: string, fileId: string) {
    const current = await this.reviewModel
      .findOne({ productId, userId })
      .select("images")
      .lean()
      .exec();
    if (!current) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found");
    }
    const image = current.images.find((candidate) => candidate.fileId === fileId);
    if (!image) {
      throw new AppError(404, "REVIEW_IMAGE_NOT_FOUND", "Review image not found");
    }

    const review = await this.reviewModel.findOneAndUpdate(
      { _id: current._id, userId, "images.fileId": fileId },
      { $pull: { images: { fileId } } },
      { new: true },
    );
    if (!review) {
      throw new AppError(409, "REVIEW_IMAGE_CHANGED", "Review image changed concurrently");
    }

    try {
      await this.imageKitFactory().files.delete(fileId);
    } catch (error) {
      await this.reviewModel.updateOne(
        { _id: current._id, userId, "images.fileId": { $ne: fileId } },
        { $push: { images: image } },
      );
      throw error;
    }
    return review;
  }

  public async removeAll(productId: string, userId: string): Promise<void> {
    const review = await this.reviewModel
      .findOne({ productId, userId })
      .select("_id images")
      .lean()
      .exec();
    if (!review || review.images.length === 0) {
      return;
    }
    const imageKit = this.imageKitFactory();
    await Promise.all(review.images.map((image) => imageKit.files.delete(image.fileId)));
    await this.reviewModel.updateOne(
      { _id: review._id, userId },
      { $set: { images: [] } },
    );
  }

  private toAsset(
    upload: Awaited<ReturnType<ImageKitClient["files"]["upload"]>>,
  ): ProductImageAsset {
    if (!upload.fileId || !upload.name || !upload.url) {
      throw new AppError(
        502,
        "IMAGEKIT_UPLOAD_INVALID",
        "ImageKit returned an incomplete upload response",
      );
    }
    return {
      fileId: upload.fileId,
      name: upload.name,
      url: upload.url,
      thumbnailUrl: upload.thumbnailUrl ?? null,
      width: upload.width ?? null,
      height: upload.height ?? null,
    };
  }
}
