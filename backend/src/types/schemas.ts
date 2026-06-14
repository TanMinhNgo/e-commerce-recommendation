import { z } from "zod";
import { actorRoleSchema } from "./actor.js";

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const saleInputSchema = z.object({
  price: z.number().int().nonnegative(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
}).refine((value) => value.endsAt > value.startsAt, {
  message: "Sale endsAt must be after startsAt",
  path: ["endsAt"],
});

const productVariantInputSchema = z.object({
  sku: z.string().trim().min(1).max(80).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(160),
  attributes: z.record(z.string(), z.string().trim().min(1).max(100)).default({}),
  price: z.number().int().nonnegative(),
  sale: saleInputSchema.nullable().default(null),
  stock: z.number().int().nonnegative(),
  isActive: z.boolean().default(true),
}).refine((value) => value.sale === null || value.sale.price < value.price, {
  message: "Sale price must be lower than the regular price",
  path: ["sale", "price"],
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().min(1).max(5000),
  price: z.number().int().nonnegative(),
  sale: saleInputSchema.nullable().default(null),
  stock: z.number().int().nonnegative(),
  variants: z.array(productVariantInputSchema).max(100).default([]),
  categories: z.array(objectIdSchema).max(10).default([]),
  tags: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
  isActive: z.boolean().default(true),
}).superRefine((value, context) => {
  if (value.variants.length > 0 && value.sale !== null) {
    context.addIssue({
      code: "custom",
      path: ["sale"],
      message: "Variant products must configure sales on individual variants",
    });
  }
  if (value.sale && value.sale.price >= value.price) {
    context.addIssue({
      code: "custom",
      path: ["sale", "price"],
      message: "Sale price must be lower than the regular price",
    });
  }
  const skus = value.variants.map((variant) => variant.sku);
  if (new Set(skus).size !== skus.length) {
    context.addIssue({
      code: "custom",
      path: ["variants"],
      message: "Variant SKUs must be unique within a product",
    });
  }
});

export const productUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().min(1).max(5000).optional(),
  price: z.number().int().nonnegative().optional(),
  sale: saleInputSchema.nullable().optional(),
  stock: z.number().int().nonnegative().optional(),
  variants: z.array(productVariantInputSchema).max(100).optional(),
  categories: z.array(objectIdSchema).max(10).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
  isActive: z.boolean().optional(),
}).superRefine((value, context) => {
  if (value.variants) {
    const skus = value.variants.map((variant) => variant.sku);
    if (new Set(skus).size !== skus.length) {
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Variant SKUs must be unique within a product",
      });
    }
  }
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  parentId: objectIdSchema.nullable().optional(),
});

export const categoryUpdateSchema = categoryInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one category field is required",
  });

export const behaviorEventInputSchema = z
  .object({
    userId: z.string().trim().min(1).max(128).optional(),
    sessionId: z.string().trim().min(1).max(128).optional(),
    type: z.enum(["view", "click", "like", "purchase", "search", "addToCart"]),
    productId: objectIdSchema.optional(),
    metadata: z.record(z.string(), z.unknown()).default({}),
  })
  .refine((value) => value.userId || value.sessionId, {
    message: "userId or sessionId is required",
  });

export const clientBehaviorEventInputSchema = z.object({
  type: z.enum(["view", "click", "like", "search", "addToCart"]),
  productId: objectIdSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const cartIdentitySchema = z
  .object({
    userId: z.string().trim().min(1).max(128).optional(),
    sessionId: z.string().trim().min(1).max(128).optional(),
  })
  .refine((value) => value.userId || value.sessionId, {
    message: "x-user-id or x-session-id header is required",
  });

export const cartItemInputSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema.optional(),
  quantity: z.number().int().min(1).max(99),
});

export const cartItemUpdateSchema = z.object({
  variantId: objectIdSchema.optional(),
  quantity: z.number().int().min(0).max(99),
});

export const couponInputSchema = z.object({
  code: z.string().trim().min(3).max(40).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(""),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.number().int().positive(),
  scope: z.enum(["order", "products", "categories"]).default("order"),
  productIds: z.array(objectIdSchema).max(100).default([]),
  categoryIds: z.array(objectIdSchema).max(100).default([]),
  minOrderAmount: z.number().int().nonnegative().default(0),
  maxDiscountAmount: z.number().int().positive().nullable().default(null),
  maxUses: z.number().int().positive().nullable().default(null),
  startsAt: z.coerce.date().default(() => new Date()),
  expiresAt: z.coerce.date(),
  isActive: z.boolean().default(true),
}).refine((value) => value.expiresAt > value.startsAt, {
  message: "expiresAt must be after startsAt",
  path: ["expiresAt"],
}).refine(
  (value) => value.discountType !== "percent" || value.discountValue <= 100,
  {
    message: "Percent discount cannot exceed 100",
    path: ["discountValue"],
  },
).superRefine((value, context) => {
  if (value.scope === "products" && value.productIds.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["productIds"],
      message: "At least one product is required for a product voucher",
    });
  }
  if (value.scope === "categories" && value.categoryIds.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["categoryIds"],
      message: "At least one category is required for a category voucher",
    });
  }
});

export const couponUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    discountType: z.enum(["percent", "fixed"]).optional(),
    discountValue: z.number().int().positive().optional(),
    scope: z.enum(["order", "products", "categories"]).optional(),
    productIds: z.array(objectIdSchema).max(100).optional(),
    categoryIds: z.array(objectIdSchema).max(100).optional(),
    minOrderAmount: z.number().int().nonnegative().optional(),
    maxDiscountAmount: z.number().int().positive().nullable().optional(),
    maxUses: z.number().int().positive().nullable().optional(),
    startsAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one voucher field is required",
  })
  .refine(
    (value) =>
      value.discountType !== "percent" ||
      value.discountValue === undefined ||
      value.discountValue <= 100,
    {
      message: "Percent discount cannot exceed 100",
      path: ["discountValue"],
    },
  )
  .refine(
    (value) =>
      value.startsAt === undefined ||
      value.expiresAt === undefined ||
      value.expiresAt > value.startsAt,
    {
      message: "expiresAt must be after startsAt",
      path: ["expiresAt"],
    },
  );

export const checkoutQuoteInputSchema = z.object({
  couponCode: z.string().trim().min(3).max(40).optional(),
  voucherCode: z.string().trim().min(3).max(40).optional(),
}).refine((value) => !(value.couponCode && value.voucherCode), {
  message: "Send either voucherCode or the legacy couponCode, not both",
});

export const checkoutInputSchema = checkoutQuoteInputSchema.extend({
  email: z.string().email(),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(120),
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(2).max(20),
    country: z.string().trim().length(2).transform((value) => value.toUpperCase()),
  }),
});

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(16)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/, "Idempotency-Key contains unsupported characters");

export const paymentReviewResolutionSchema = z.object({
  action: z.enum(["fulfill", "refund"]),
  note: z.string().trim().min(3).max(1000),
});

export const shopOrderStatusUpdateSchema = z.object({
  status: z.enum(["processing", "ready_for_pickup"]),
});

export const shipperAssignmentSchema = z.object({
  shipperId: z.string().trim().min(1).max(128),
});

export const shipperOrderStatusUpdateSchema = z.object({
  status: z.enum(["shipping", "delivered", "delivery_failed"]),
  note: z.string().trim().min(3).max(1000).optional(),
}).refine(
  (value) => value.status !== "delivery_failed" || value.note !== undefined,
  { message: "note is required when delivery fails", path: ["note"] },
);

export const refundRequestSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});

export const refundDecisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().min(3).max(1000),
});

export const userRoleUpdateSchema = z.object({
  role: actorRoleSchema,
});

export const accountAddressInputSchema = z.object({
  label: z.string().trim().min(1).max(60),
  fullName: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).default(""),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(2).max(20),
  country: z.string().trim().length(2).transform((value) => value.toUpperCase()),
  isDefault: z.boolean().default(false),
});

export const accountAddressUpdateSchema = accountAddressInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one address field is required",
  });

export const accountPreferencesSchema = z.object({
  categories: z.array(objectIdSchema).max(10),
  tags: z
    .array(z.string().trim().min(1).max(50))
    .max(30)
    .transform((tags) => [...new Set(tags.map((tag) => tag.toLowerCase()))]),
});

export const wishlistItemSchema = z.object({
  productId: objectIdSchema,
});

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1).max(2000),
});

export const reviewUpdateSchema = reviewInputSchema.partial().refine(
  (value) => value.rating !== undefined || value.body !== undefined,
  { message: "At least one review field is required" },
);

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdate = z.infer<typeof productUpdateSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryUpdate = z.infer<typeof categoryUpdateSchema>;
export type BehaviorEventInput = z.infer<typeof behaviorEventInputSchema>;
export type CartIdentity = z.infer<typeof cartIdentitySchema>;
export type CartItemInput = z.infer<typeof cartItemInputSchema>;
export type CouponInput = z.infer<typeof couponInputSchema>;
export type CouponUpdate = z.infer<typeof couponUpdateSchema>;
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
export type PaymentReviewResolution = z.infer<typeof paymentReviewResolutionSchema>;
export type ShopOrderStatusUpdate = z.infer<typeof shopOrderStatusUpdateSchema>;
export type ShipperAssignment = z.infer<typeof shipperAssignmentSchema>;
export type ShipperOrderStatusUpdate = z.infer<typeof shipperOrderStatusUpdateSchema>;
export type RefundRequest = z.infer<typeof refundRequestSchema>;
export type RefundDecision = z.infer<typeof refundDecisionSchema>;
export type UserRoleUpdate = z.infer<typeof userRoleUpdateSchema>;
export type AccountAddressInput = z.infer<typeof accountAddressInputSchema>;
export type AccountAddressUpdate = z.infer<typeof accountAddressUpdateSchema>;
export type AccountPreferences = z.infer<typeof accountPreferencesSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
export type ReviewUpdate = z.infer<typeof reviewUpdateSchema>;
