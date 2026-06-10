import type { ClientSession } from "mongoose";
import { Product } from "../../models/shop/Product.js";

export interface InventoryItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export class InventoryService {
  public constructor(private readonly productModel = Product) {}

  public async reserve(item: InventoryItem, session: ClientSession): Promise<boolean> {
    const result = item.variantId
      ? await this.productModel.updateOne(
          {
            _id: item.productId,
            isActive: true,
            variants: {
              $elemMatch: {
                _id: item.variantId,
                isActive: true,
                stock: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: {
              "variants.$[variant].stock": -item.quantity,
              stock: -item.quantity,
            },
          },
          {
            session,
            arrayFilters: [{ "variant._id": item.variantId }],
          },
        )
      : await this.productModel.updateOne(
          {
            _id: item.productId,
            isActive: true,
            variants: { $size: 0 },
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { session },
        );
    return result.modifiedCount === 1;
  }

  public async release(item: InventoryItem, session: ClientSession): Promise<void> {
    if (item.variantId) {
      await this.productModel.updateOne(
        { _id: item.productId, "variants._id": item.variantId },
        {
          $inc: {
            "variants.$[variant].stock": item.quantity,
            stock: item.quantity,
          },
        },
        {
          session,
          arrayFilters: [{ "variant._id": item.variantId }],
        },
      );
      return;
    }
    await this.productModel.updateOne(
      { _id: item.productId, variants: { $size: 0 } },
      { $inc: { stock: item.quantity } },
      { session },
    );
  }
}
