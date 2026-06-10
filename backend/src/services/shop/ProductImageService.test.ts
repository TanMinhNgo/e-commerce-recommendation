import { describe, expect, it, vi } from "vitest";
import { Product } from "../../models/shop/Product.js";
import { ProductImageService } from "./ProductImageService.js";

const productId = "507f1f77bcf86cd799439011";
const file = {
  buffer: Buffer.from("image"),
  originalname: "shoe.png",
  mimetype: "image/png",
} as Express.Multer.File;

describe("ProductImageService", () => {
  it("uploads to ImageKit and appends structured metadata", async () => {
    const exec = vi.fn().mockResolvedValue({
      _id: productId,
      slug: "running-shoe",
      images: [],
    });
    const productModel = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ exec }),
      }),
      findOneAndUpdate: vi.fn().mockResolvedValue({ _id: productId }),
    } as unknown as typeof Product;
    const upload = vi.fn().mockResolvedValue({
      fileId: "imagekit-file-1",
      name: "shoe_1.png",
      url: "https://ik.imagekit.io/store/shoe_1.png",
      thumbnailUrl: "https://ik.imagekit.io/store/tr:n-thumb/shoe_1.png",
      width: 1000,
      height: 1000,
    });
    const service = new ProductImageService(
      productModel,
      () => ({ files: { upload, delete: vi.fn() } }),
    );

    await service.upload(productId, file);

    expect(upload).toHaveBeenCalledWith(expect.objectContaining({
      fileName: "shoe.png",
      folder: "/products/running-shoe",
      useUniqueFileName: true,
      tags: ["product", "running-shoe"],
    }));
    expect(productModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: productId, "images.11": { $exists: false } },
      {
        $push: {
          images: {
            fileId: "imagekit-file-1",
            name: "shoe_1.png",
            url: "https://ik.imagekit.io/store/shoe_1.png",
            thumbnailUrl: "https://ik.imagekit.io/store/tr:n-thumb/shoe_1.png",
            width: 1000,
            height: 1000,
          },
        },
      },
      { new: true, runValidators: true },
    );
  });

  it("deletes the uploaded asset when MongoDB cannot append it", async () => {
    const productModel = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue({
            _id: productId,
            slug: "running-shoe",
            images: [],
          }),
        }),
      }),
      findOneAndUpdate: vi.fn().mockResolvedValue(null),
    } as unknown as typeof Product;
    const removeRemote = vi.fn().mockResolvedValue(undefined);
    const service = new ProductImageService(
      productModel,
      () => ({
        files: {
          upload: vi.fn().mockResolvedValue({
            fileId: "imagekit-file-1",
            name: "shoe.png",
            url: "https://ik.imagekit.io/store/shoe.png",
          }),
          delete: removeRemote,
        },
      }),
    );

    await expect(service.upload(productId, file)).rejects.toMatchObject({
      code: "PRODUCT_IMAGE_LIMIT",
    });
    expect(removeRemote).toHaveBeenCalledWith("imagekit-file-1");
  });

  it("rejects deleting an image that is not owned by the product", async () => {
    const productModel = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({ _id: productId, images: [] }),
          }),
        }),
      }),
    } as unknown as typeof Product;
    const service = new ProductImageService(productModel);

    await expect(service.remove(productId, "other-file")).rejects.toMatchObject({
      code: "PRODUCT_IMAGE_NOT_FOUND",
    });
  });
});
