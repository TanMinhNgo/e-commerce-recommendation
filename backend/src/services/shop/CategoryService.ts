import { Category } from "../../models/shop/Category.js";
import type { CategoryInput } from "../../types/schemas.js";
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
}
