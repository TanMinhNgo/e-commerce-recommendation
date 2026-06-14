import { Category } from "../../models/shop/Category.js";
import { Coupon } from "../../models/shop/Coupon.js";
import { Product } from "../../models/shop/Product.js";
import type { CategoryInput, CategoryUpdate } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import { slugify } from "../../utils/slugify.js";

export class CategoryService {
  public constructor(private readonly categoryModel = Category) {}

  /** Returns categories in stable display order. */
  public async list() {
    return this.categoryModel.find().sort({ name: 1 }).lean().exec();
  }

  /** Creates a category with a unique URL slug. */
  public async create(input: CategoryInput) {
    const slug = input.slug ? slugify(input.slug) : slugify(input.name);
    const existing = await this.categoryModel.exists({ slug });
    if (existing) {
      throw new AppError(409, "CATEGORY_SLUG_EXISTS", "A category with this slug already exists");
    }
    return this.categoryModel.create({
      name: input.name,
      slug,
      ...(input.parentId === undefined ? {} : { parentId: input.parentId }),
    });
  }

  /** Updates a category while preserving slug uniqueness and valid parent links. */
  public async update(id: string, input: CategoryUpdate) {
    const update: Record<string, unknown> = { ...input };
    if (input.parentId === id) {
      throw new AppError(400, "CATEGORY_PARENT_INVALID", "A category cannot be its own parent");
    }
    if (input.slug !== undefined || input.name !== undefined) {
      const slug = slugify(input.slug ?? (input.name as string));
      const existing = await this.categoryModel.exists({ slug, _id: { $ne: id } });
      if (existing) {
        throw new AppError(409, "CATEGORY_SLUG_EXISTS", "A category with this slug already exists");
      }
      update.slug = slug;
    }
    if (input.parentId) {
      const parent = await this.categoryModel.exists({ _id: input.parentId });
      if (!parent) {
        throw new AppError(404, "CATEGORY_PARENT_NOT_FOUND", "Parent category not found");
      }
    }
    const category = await this.categoryModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found");
    }
    return category;
  }

  /** Deletes a category only when no catalog or voucher records reference it. */
  public async remove(id: string) {
    const [child, product, voucher] = await Promise.all([
      this.categoryModel.exists({ parentId: id }),
      Product.exists({ categories: id }),
      Coupon.exists({ categoryIds: id }),
    ]);
    if (child || product || voucher) {
      throw new AppError(
        409,
        "CATEGORY_IN_USE",
        "Category is referenced by products, vouchers, or child categories",
      );
    }
    const category = await this.categoryModel.findByIdAndDelete(id).exec();
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Category not found");
    }
    return category;
  }
}
