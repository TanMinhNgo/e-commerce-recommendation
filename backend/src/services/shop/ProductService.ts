import type { QueryFilter } from "mongoose";
import { Product } from "../../models/shop/Product.js";
import type { ProductInput, ProductUpdate } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import { slugify } from "../../utils/slugify.js";
import { resolvePrice } from "../../utils/pricing.js";
import type { RecommendationIdentity } from "../recommendations/recommendationTypes.js";
import { SearchRerankingService } from "../recommendations/SearchRerankingService.js";

interface ProductListQuery {
  page: number;
  limit: number;
  search?: string | undefined;
  category?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
}

interface StaffProductListQuery extends ProductListQuery {
  status?: "all" | "active" | "inactive";
}

export class ProductService {
  public constructor(
    private readonly productModel = Product,
    private readonly searchRerankingService = new SearchRerankingService(),
  ) {}

  /** Returns active products using server-controlled filtering, sorting, and pagination. */
  public async list(
    query: ProductListQuery,
    identity?: RecommendationIdentity,
  ) {
    const filter: QueryFilter<unknown> = { isActive: true };
    if (query.search) {
      filter.$text = { $search: query.search };
    }
    if (query.category) {
      filter.categories = query.category;
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {
        ...(query.minPrice === undefined ? {} : { $gte: query.minPrice }),
        ...(query.maxPrice === undefined ? {} : { $lte: query.maxPrice }),
      };
    }

    const sort =
      query.sort === "price_asc"
        ? { price: 1 as const }
        : query.sort === "price_desc"
          ? { price: -1 as const }
          : query.sort === "popular"
            ? { popularityScore: -1 as const, createdAt: -1 as const }
            : { createdAt: -1 as const };

    const personalizedSearch = Boolean(query.search && identity);
    const skip = personalizedSearch ? 0 : (query.page - 1) * query.limit;
    const fetchLimit = personalizedSearch
      ? Math.min(100, query.page * query.limit)
      : query.limit;
    const [items, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate("categories", "name slug")
        .sort(sort)
        .skip(skip)
        .limit(fetchLimit)
        .lean()
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    const orderedItems =
      query.search && identity
        ? await this.searchRerankingService.rerank(items, identity, query.search)
        : items;
    const pageItems = personalizedSearch
      ? orderedItems.slice((query.page - 1) * query.limit, query.page * query.limit)
      : orderedItems;

    return {
      items: pageItems.map((item) => this.withPricing(item)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  /** Returns the complete staff catalog, including inactive products. */
  public async listForStaff(query: StaffProductListQuery) {
    const filter: QueryFilter<unknown> = {
      ...(query.status === "active"
        ? { isActive: true }
        : query.status === "inactive"
          ? { isActive: false }
          : {}),
      ...(query.search ? { $text: { $search: query.search } } : {}),
      ...(query.category ? { categories: query.category } : {}),
    };
    const [items, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate("categories", "name slug")
        .sort({ updatedAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean()
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);
    return {
      items: items.map((item) => this.withPricing(item)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  /** Finds one active product by its public slug. */
  public async getBySlug(slug: string) {
    const product = await this.productModel
      .findOne({ slug, isActive: true })
      .populate("categories", "name slug")
      .lean()
      .exec();

    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    return this.withPricing(product);
  }

  /** Creates a product and guarantees a unique slug. */
  public async create(input: ProductInput) {
    const slug = input.slug ? slugify(input.slug) : slugify(input.name);
    const existing = await this.productModel.exists({ slug });
    if (existing) {
      throw new AppError(409, "PRODUCT_SLUG_EXISTS", "A product with this slug already exists");
    }
    return this.productModel.create({
      ...input,
      ...this.variantSummary(input.variants, input.price, input.stock),
      slug,
    });
  }

  /** Updates a product while preserving slug uniqueness. */
  public async update(id: string, input: ProductUpdate) {
    const update: Record<string, unknown> = { ...input };
    if (
      input.variants === undefined &&
      (input.price !== undefined || input.stock !== undefined)
    ) {
      const current = await this.productModel
        .findById(id)
        .select("variants sale")
        .lean()
        .exec();
      if (!current) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
      }
      if (current.variants.length > 0) {
        throw new AppError(
          400,
          "VARIANT_INVENTORY_REQUIRED",
          "Variant products must update price and stock through the variants array",
        );
      }
      if (
        input.price !== undefined &&
        current.sale &&
        current.sale.price >= input.price &&
        input.sale === undefined
      ) {
        throw new AppError(
          400,
          "SALE_PRICE_INVALID",
          "Clear or lower the current sale before reducing the regular price",
        );
      }
    }
    if (input.sale !== undefined) {
      const current = await this.productModel
        .findById(id)
        .select("price variants")
        .lean()
        .exec();
      if (!current) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
      }
      if (input.sale && current.variants.length > 0 && input.variants === undefined) {
        throw new AppError(
          400,
          "PRODUCT_SALE_NOT_ALLOWED",
          "Variant products must configure sales on individual variants",
        );
      }
      const regularPrice = input.price ?? current.price;
      if (input.sale && input.sale.price >= regularPrice) {
        throw new AppError(
          400,
          "SALE_PRICE_INVALID",
          "Sale price must be lower than the regular price",
        );
      }
    }
    if (input.slug !== undefined) {
      const normalizedSlug = slugify(input.slug);
      update.slug = normalizedSlug;
      const existing = await this.productModel.exists({
        slug: normalizedSlug,
        _id: { $ne: id },
      });
      if (existing) {
        throw new AppError(409, "PRODUCT_SLUG_EXISTS", "A product with this slug already exists");
      }
    }
    if (input.variants !== undefined) {
      const current = await this.productModel
        .findById(id)
        .select("variants price sale stock")
        .lean()
        .exec();
      if (!current) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
      }
      const incomingSkus = new Set(input.variants.map((variant) => variant.sku));
      const removedVariant = current.variants.find(
        (variant) => !incomingSkus.has(variant.sku),
      );
      if (removedVariant) {
        throw new AppError(
          400,
          "VARIANT_REMOVAL_NOT_ALLOWED",
          "Existing variants cannot be removed; mark them inactive instead",
        );
      }
      if (input.variants.length > 0 && (input.sale ?? current.sale)) {
        throw new AppError(
          400,
          "PRODUCT_SALE_NOT_ALLOWED",
          "Variant products must configure sales on individual variants",
        );
      }
      const idsBySku = new Map(current.variants.map((variant) => [variant.sku, variant._id]));
      update.variants = input.variants.map((variant) => ({
        ...variant,
        ...(idsBySku.get(variant.sku) ? { _id: idsBySku.get(variant.sku) } : {}),
      }));
      Object.assign(
        update,
        this.variantSummary(
          input.variants,
          input.price ?? current.price,
          input.stock ?? current.stock,
        ),
      );
    }

    const product = await this.productModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    return product;
  }

  private variantSummary(
    variants: ProductInput["variants"],
    fallbackPrice: number,
    fallbackStock: number,
  ): { price: number; stock: number } {
    if (variants.length === 0) {
      return { price: fallbackPrice, stock: fallbackStock };
    }
    const active = variants.filter((variant) => variant.isActive);
    const sellable = active.length > 0 ? active : variants;
    return {
      price: Math.min(...sellable.map((variant) => variant.price)),
      stock: active.reduce((total, variant) => total + variant.stock, 0),
    };
  }

  private withPricing<T extends {
    price: number;
    sale?: { price: number; startsAt: Date; endsAt: Date } | null;
    variants: Array<{
      price: number;
      sale?: { price: number; startsAt: Date; endsAt: Date } | null;
      isActive: boolean;
    }>;
  }>(product: T) {
    const variants = product.variants.map((variant) => ({
      ...variant,
      ...resolvePrice(variant.price, variant.sale),
    }));
    if (variants.length > 0) {
      const activeVariants = variants.filter((variant) => variant.isActive);
      const sellableVariants = activeVariants.length > 0 ? activeVariants : variants;
      const effectivePrice = Math.min(
        ...sellableVariants.map((variant) => variant.effectivePrice),
      );
      return {
        ...product,
        variants,
        originalPrice: product.price,
        effectivePrice,
        isOnSale: sellableVariants.some((variant) => variant.isOnSale),
        discountPercent: Math.max(
          ...sellableVariants.map((variant) => variant.discountPercent),
        ),
      };
    }
    return {
      ...product,
      variants,
      ...resolvePrice(product.price, product.sale),
    };
  }

  /** Soft-deletes a product so historical order references remain valid. */
  public async remove(id: string) {
    const product = await this.productModel
      .findByIdAndUpdate(id, { isActive: false }, { new: true })
      .exec();
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    return product;
  }
}
