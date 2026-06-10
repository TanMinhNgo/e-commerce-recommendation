import { toFile } from "@imagekit/nodejs";
import { env } from "../../config/env.js";
import { getImageKit } from "../../lib/imagekit.js";
import { Product } from "../../models/shop/Product.js";
import { AppError } from "../../utils/AppError.js";

export interface ProductImageAsset {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
}

interface ImageKitFiles {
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
}

interface ImageKitClient {
  files: ImageKitFiles;
}

export class ProductImageService {
  public constructor(
    private readonly productModel = Product,
    private readonly imageKitFactory: () => ImageKitClient = getImageKit,
  ) {}

  /** Uploads one validated image and atomically appends its metadata to the product. */
  public async upload(
    productId: string,
    file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new AppError(400, "PRODUCT_IMAGE_REQUIRED", "Product image file is required");
    }
    const product = await this.productModel.findById(productId).select("_id slug images").exec();
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    if (product.images.length >= 12) {
      throw new AppError(409, "PRODUCT_IMAGE_LIMIT", "A product can have at most 12 images");
    }

    const imageKit = this.imageKitFactory();
    const upload = await imageKit.files.upload({
      file: await toFile(file.buffer, file.originalname, { type: file.mimetype }),
      fileName: file.originalname,
      folder: `${env.IMAGEKIT_PRODUCT_FOLDER}/${product.slug}`,
      useUniqueFileName: true,
      tags: ["product", product.slug],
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
      const updated = await this.productModel.findOneAndUpdate(
        { _id: productId, "images.11": { $exists: false } },
        { $push: { images: asset } },
        { new: true, runValidators: true },
      );
      if (!updated) {
        throw new AppError(409, "PRODUCT_IMAGE_LIMIT", "A product can have at most 12 images");
      }
      return updated;
    } catch (error) {
      await imageKit.files.delete(asset.fileId).catch(() => undefined);
      throw error;
    }
  }

  /** Removes an owned ImageKit asset from the product and then deletes the remote file. */
  public async remove(productId: string, fileId: string) {
    const current = await this.productModel.findById(productId).select("images").lean().exec();
    if (!current) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    const image = current.images.find((candidate) => candidate.fileId === fileId);
    if (!image) {
      throw new AppError(404, "PRODUCT_IMAGE_NOT_FOUND", "Product image not found");
    }

    const product = await this.productModel.findOneAndUpdate(
      { _id: productId, "images.fileId": fileId },
      { $pull: { images: { fileId } } },
      { new: true },
    );
    if (!product) {
      throw new AppError(409, "PRODUCT_IMAGE_CHANGED", "Product image changed concurrently");
    }

    try {
      await this.imageKitFactory().files.delete(fileId);
    } catch (error) {
      await this.productModel.updateOne(
        { _id: productId, "images.fileId": { $ne: fileId } },
        { $push: { images: image } },
      );
      throw error;
    }
    return product;
  }

  private toAsset(upload: Awaited<ReturnType<ImageKitFiles["upload"]>>): ProductImageAsset {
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
