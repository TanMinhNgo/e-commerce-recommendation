const envelope = (data: Record<string, unknown>) => ({
  type: "object",
  required: ["data", "meta", "error"],
  properties: {
    data,
    meta: { oneOf: [{ type: "object" }, { type: "null" }] },
    error: { type: ["object", "null"] },
  },
});

const identityHeaders = [
  {
    in: "header",
    name: "x-session-id",
    schema: { type: "string" },
    description:
      "Signed guest session token issued by POST /api/v1/auth/guest-session. Omit when sending a Clerk bearer token.",
  },
];

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "E-Commerce Recommendation API",
    version: "1.1.0",
    description:
      "Catalog, cart, checkout, orders, behavior events, and recommendation surfaces.",
  },
  servers: [{ url: "/", description: "Current server" }],
  tags: [
    { name: "System" },
    { name: "Products" },
    { name: "Categories" },
    { name: "Cart" },
    { name: "Checkout" },
    { name: "Orders" },
    { name: "Reviews" },
    { name: "Recommendations" },
    { name: "Admin" },
    { name: "Shop Staff" },
    { name: "Shipping" },
    { name: "Webhooks" },
  ],
  components: {
    securitySchemes: {
      StripeSignature: { type: "apiKey", in: "header", name: "stripe-signature" },
      ClerkBearer: { type: "http", scheme: "bearer", bearerFormat: "Clerk session token" },
      ClerkWebhookSignature: { type: "apiKey", in: "header", name: "svix-signature" },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string", example: "VALIDATION_ERROR" },
          message: { type: "string" },
          details: {},
        },
      },
      Product: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          slug: { type: "string" },
          description: { type: "string" },
          price: { type: "integer", description: "Price in cents" },
          sale: {
            oneOf: [{ $ref: "#/components/schemas/Sale" }, { type: "null" }],
          },
          originalPrice: { type: "integer" },
          effectivePrice: { type: "integer" },
          isOnSale: { type: "boolean" },
          discountPercent: { type: "integer" },
          stock: { type: "integer" },
          variants: {
            type: "array",
            items: { $ref: "#/components/schemas/ProductVariant" },
          },
          images: {
            type: "array",
            items: { $ref: "#/components/schemas/ProductImage" },
          },
          tags: { type: "array", items: { type: "string" } },
          isActive: { type: "boolean" },
        },
      },
      ProductInput: {
        type: "object",
        required: ["name", "description", "price", "stock"],
        properties: {
          name: { type: "string" },
          slug: { type: "string" },
          description: { type: "string" },
          price: { type: "integer", minimum: 0 },
          sale: {
            oneOf: [{ $ref: "#/components/schemas/SaleInput" }, { type: "null" }],
          },
          stock: { type: "integer", minimum: 0 },
          variants: {
            type: "array",
            maxItems: 100,
            items: { $ref: "#/components/schemas/ProductVariantInput" },
          },
          categories: { type: "array", items: { type: "string" } },
          tags: { type: "array", items: { type: "string" } },
          isActive: { type: "boolean" },
        },
      },
      ProductImage: {
        type: "object",
        required: ["fileId", "name", "url"],
        properties: {
          fileId: { type: "string" },
          name: { type: "string" },
          url: { type: "string", format: "uri" },
          thumbnailUrl: {
            oneOf: [{ type: "string", format: "uri" }, { type: "null" }],
          },
          width: { oneOf: [{ type: "integer" }, { type: "null" }] },
          height: { oneOf: [{ type: "integer" }, { type: "null" }] },
        },
      },
      Sale: {
        type: "object",
        properties: {
          price: { type: "integer", minimum: 0 },
          startsAt: { type: "string", format: "date-time" },
          endsAt: { type: "string", format: "date-time" },
        },
      },
      SaleInput: {
        type: "object",
        required: ["price", "startsAt", "endsAt"],
        properties: {
          price: { type: "integer", minimum: 0 },
          startsAt: { type: "string", format: "date-time" },
          endsAt: { type: "string", format: "date-time" },
        },
      },
      ProductVariant: {
        type: "object",
        properties: {
          _id: { type: "string" },
          sku: { type: "string" },
          name: { type: "string" },
          attributes: { type: "object", additionalProperties: { type: "string" } },
          price: { type: "integer", minimum: 0, description: "Price in cents" },
          sale: {
            oneOf: [{ $ref: "#/components/schemas/Sale" }, { type: "null" }],
          },
          originalPrice: { type: "integer" },
          effectivePrice: { type: "integer" },
          isOnSale: { type: "boolean" },
          discountPercent: { type: "integer" },
          stock: { type: "integer", minimum: 0 },
          isActive: { type: "boolean" },
        },
      },
      ProductVariantInput: {
        type: "object",
        required: ["sku", "name", "price", "stock"],
        properties: {
          sku: { type: "string", maxLength: 80 },
          name: { type: "string", maxLength: 160 },
          attributes: { type: "object", additionalProperties: { type: "string" } },
          price: { type: "integer", minimum: 0 },
          sale: {
            oneOf: [{ $ref: "#/components/schemas/SaleInput" }, { type: "null" }],
          },
          stock: { type: "integer", minimum: 0 },
          isActive: { type: "boolean", default: true },
        },
      },
      CartItemInput: {
        type: "object",
        required: ["productId", "quantity"],
        properties: {
          productId: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
          variantId: {
            type: "string",
            pattern: "^[a-fA-F0-9]{24}$",
            description: "Required when the product has variants.",
          },
          quantity: { type: "integer", minimum: 1, maximum: 99 },
        },
      },
      CheckoutInput: {
        type: "object",
        required: ["email", "shippingAddress"],
        properties: {
          voucherCode: { type: "string" },
          couponCode: {
            type: "string",
            deprecated: true,
            description: "Legacy alias for voucherCode.",
          },
          email: { type: "string", format: "email" },
          shippingAddress: {
            type: "object",
            required: ["fullName", "line1", "city", "state", "postalCode", "country"],
            properties: {
              fullName: { type: "string" },
              line1: { type: "string" },
              line2: { type: "string" },
              city: { type: "string" },
              state: { type: "string" },
              postalCode: { type: "string" },
              country: { type: "string", minLength: 2, maxLength: 2 },
            },
          },
        },
      },
      BehaviorEventInput: {
        type: "object",
        required: ["type"],
        properties: {
          type: {
            type: "string",
            enum: ["view", "click", "like", "purchase", "search", "addToCart"],
          },
          productId: { type: "string" },
          metadata: { type: "object", additionalProperties: true },
        },
      },
      PaymentReviewResolutionInput: {
        type: "object",
        required: ["action", "note"],
        properties: {
          action: { type: "string", enum: ["fulfill", "refund"] },
          note: { type: "string", minLength: 3, maxLength: 1000 },
        },
      },
      ShopOrderStatusUpdateInput: {
        type: "object",
        required: ["status"],
        properties: {
          status: {
            type: "string",
            enum: ["processing", "ready_for_pickup"],
          },
        },
      },
      ShipperOrderStatusUpdateInput: {
        type: "object",
        required: ["status"],
        properties: {
          status: {
            type: "string",
            enum: ["shipping", "delivered", "delivery_failed"],
          },
          note: { type: "string", minLength: 3, maxLength: 1000 },
        },
      },
      RefundDecisionInput: {
        type: "object",
        required: ["decision", "note"],
        properties: {
          decision: { type: "string", enum: ["approve", "reject"] },
          note: { type: "string", minLength: 3, maxLength: 1000 },
        },
      },
      UserRoleUpdateInput: {
        type: "object",
        required: ["role"],
        properties: {
          role: {
            type: "string",
            enum: ["customer", "shop_staff", "shipper", "admin"],
          },
        },
      },
      AccountAddressInput: {
        type: "object",
        required: [
          "label",
          "fullName",
          "line1",
          "city",
          "state",
          "postalCode",
          "country",
        ],
        properties: {
          label: { type: "string", maxLength: 60 },
          fullName: { type: "string", maxLength: 120 },
          line1: { type: "string", maxLength: 200 },
          line2: { type: "string", maxLength: 200 },
          city: { type: "string", maxLength: 100 },
          state: { type: "string", maxLength: 100 },
          postalCode: { type: "string", maxLength: 20 },
          country: { type: "string", minLength: 2, maxLength: 2 },
          isDefault: { type: "boolean", default: false },
        },
      },
      AccountPreferencesInput: {
        type: "object",
        required: ["categories", "tags"],
        properties: {
          categories: {
            type: "array",
            maxItems: 10,
            items: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
          },
          tags: {
            type: "array",
            maxItems: 30,
            items: { type: "string", maxLength: 50 },
          },
        },
      },
      Review: {
        type: "object",
        properties: {
          _id: { type: "string" },
          productId: { type: "string" },
          rating: { type: "integer", minimum: 1, maximum: 5 },
          body: { type: "string" },
          verifiedPurchase: { type: "boolean" },
          images: {
            type: "array",
            maxItems: 6,
            items: { $ref: "#/components/schemas/ProductImage" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ReviewInput: {
        type: "object",
        required: ["rating", "body"],
        properties: {
          rating: { type: "integer", minimum: 1, maximum: 5 },
          body: { type: "string", minLength: 1, maxLength: 2000 },
        },
      },
      VoucherInput: {
        type: "object",
        required: ["code", "name", "discountType", "discountValue", "expiresAt"],
        properties: {
          code: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          discountType: { type: "string", enum: ["percent", "fixed"] },
          discountValue: { type: "integer", minimum: 1 },
          scope: { type: "string", enum: ["order", "products", "categories"] },
          productIds: { type: "array", items: { type: "string" } },
          categoryIds: { type: "array", items: { type: "string" } },
          minOrderAmount: { type: "integer", minimum: 0 },
          maxDiscountAmount: {
            oneOf: [{ type: "integer", minimum: 1 }, { type: "null" }],
          },
          maxUses: { oneOf: [{ type: "integer", minimum: 1 }, { type: "null" }] },
          startsAt: { type: "string", format: "date-time" },
          expiresAt: { type: "string", format: "date-time" },
          isActive: { type: "boolean" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Process liveness check",
        responses: { "200": { description: "Process is alive" } },
      },
    },
    "/ready": {
      get: {
        tags: ["System"],
        summary: "MongoDB and Redis readiness check",
        responses: {
          "200": { description: "All required dependencies are responsive" },
          "503": { description: "At least one required dependency is unavailable" },
        },
      },
    },
    "/metrics": {
      get: {
        tags: ["System"],
        summary: "Prometheus metrics",
        description:
          "Available when METRICS_ENABLED=true. Restrict this route at the ingress or private network boundary in production.",
        responses: {
          "200": {
            description: "Prometheus text exposition format",
            content: {
              "text/plain": {
                schema: { type: "string" },
              },
            },
          },
        },
      },
    },
    "/api/v1/products": {
      get: {
        tags: ["Products"],
        summary: "List and search products",
        description:
          "Search results are personalized for authenticated users and signed guests, with heuristic fallback when SageMaker is unavailable.",
        parameters: [
          { in: "query", name: "page", schema: { type: "integer", default: 1 } },
          { in: "query", name: "limit", schema: { type: "integer", default: 20 } },
          { in: "query", name: "search", schema: { type: "string" } },
          { in: "query", name: "category", schema: { type: "string" } },
          {
            in: "query",
            name: "sort",
            schema: { type: "string", enum: ["newest", "price_asc", "price_desc", "popular"] },
          },
        ],
        responses: {
          "200": {
            description: "Paginated products",
            content: {
              "application/json": {
                schema: envelope({
                  type: "array",
                  items: { $ref: "#/components/schemas/Product" },
                }),
              },
            },
          },
        },
      },
    },
    "/api/v1/products/{slug}": {
      get: {
        tags: ["Products"],
        summary: "Get product by slug",
        parameters: [{ in: "path", name: "slug", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Product" }, "404": { description: "Not found" } },
      },
    },
    "/api/v1/products/{productId}/reviews": {
      get: {
        tags: ["Reviews"],
        summary: "List product reviews",
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
          { in: "query", name: "page", schema: { type: "integer", default: 1 } },
          { in: "query", name: "limit", schema: { type: "integer", default: 20 } },
        ],
        responses: { "200": { description: "Paginated reviews" } },
      },
      post: {
        tags: ["Reviews"],
        summary: "Create an authenticated user's product review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ReviewInput" } },
          },
        },
        responses: {
          "201": { description: "Review created" },
          "409": { description: "User already reviewed this product" },
        },
      },
    },
    "/api/v1/products/{productId}/reviews/me": {
      get: {
        tags: ["Reviews"],
        summary: "Get the authenticated user's product review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Review or null when the user has not reviewed the product" },
        },
      },
      patch: {
        tags: ["Reviews"],
        summary: "Update the authenticated user's product review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                minProperties: 1,
                properties: {
                  rating: { type: "integer", minimum: 1, maximum: 5 },
                  body: { type: "string", minLength: 1, maxLength: 2000 },
                },
              },
            },
          },
        },
        responses: { "200": { description: "Review updated" } },
      },
      delete: {
        tags: ["Reviews"],
        summary: "Delete the authenticated user's product review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Review deleted" } },
      },
    },
    "/api/v1/products/{productId}/reviews/me/images": {
      post: {
        tags: ["Reviews"],
        summary: "Upload an ImageKit image to the authenticated user's review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["image"],
                properties: {
                  image: {
                    type: "string",
                    format: "binary",
                    description: "JPEG, PNG, WebP, or AVIF; maximum 5 MB.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Image uploaded and attached to the review" },
          "404": { description: "The authenticated user has not created a review" },
          "409": { description: "Review already has 6 images" },
          "413": { description: "Image exceeds 5 MB" },
        },
      },
    },
    "/api/v1/products/{productId}/reviews/me/images/{fileId}": {
      delete: {
        tags: ["Reviews"],
        summary: "Delete one image owned by the authenticated user's review",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
          { in: "path", name: "fileId", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Review image removed" },
          "404": { description: "Review or owned image not found" },
        },
      },
    },
    "/api/v1/categories": {
      get: {
        tags: ["Categories"],
        summary: "List categories",
        responses: { "200": { description: "Categories" } },
      },
    },
    "/api/v1/vouchers": {
      get: {
        tags: ["Checkout"],
        summary: "List currently active public vouchers",
        responses: { "200": { description: "Active vouchers" } },
      },
    },
    "/api/v1/cart": {
      get: {
        tags: ["Cart"],
        summary: "Get cart",
        parameters: identityHeaders,
        responses: { "200": { description: "Hydrated cart" } },
      },
      delete: {
        tags: ["Cart"],
        summary: "Clear cart",
        parameters: identityHeaders,
        responses: { "200": { description: "Cart cleared" } },
      },
    },
    "/api/v1/cart/items": {
      post: {
        tags: ["Cart"],
        summary: "Add item to cart",
        parameters: identityHeaders,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CartItemInput" } },
          },
        },
        responses: { "201": { description: "Updated cart" }, "409": { description: "Stock error" } },
      },
    },
    "/api/v1/cart/items/{productId}": {
      patch: {
        tags: ["Cart"],
        summary: "Update or remove a cart item",
        parameters: [
          ...identityHeaders,
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["quantity"],
                properties: {
                  variantId: {
                    type: "string",
                    pattern: "^[a-fA-F0-9]{24}$",
                    description: "Required to identify a variant cart line.",
                  },
                  quantity: { type: "integer", minimum: 0, maximum: 99 },
                },
              },
            },
          },
        },
        responses: { "200": { description: "Updated cart" } },
      },
    },
    "/api/v1/checkout/quote": {
      post: {
        tags: ["Checkout"],
        summary: "Calculate a server-authoritative checkout quote",
        parameters: identityHeaders,
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  voucherCode: { type: "string" },
                  couponCode: {
                    type: "string",
                    deprecated: true,
                    description: "Legacy alias for voucherCode.",
                  },
                },
              },
            },
          },
        },
        responses: { "200": { description: "Quote" } },
      },
    },
    "/api/v1/checkout": {
      post: {
        tags: ["Checkout"],
        summary: "Create pending order and Stripe Checkout Session",
        parameters: [
          ...identityHeaders,
          {
            in: "header",
            name: "Idempotency-Key",
            required: true,
            schema: { type: "string", minLength: 16, maxLength: 128 },
            description: "Stable unique key reused for retries of the same checkout attempt.",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                allOf: [
                  { $ref: "#/components/schemas/CheckoutInput" },
                  {
                    type: "object",
                    properties: {
                      voucherCode: { type: "string" },
                      couponCode: { type: "string", deprecated: true },
                    },
                  },
                ],
              },
            },
          },
        },
        responses: {
          "201": { description: "Order id and Stripe-hosted checkout URL" },
          "503": { description: "Stripe is not configured" },
          "429": { description: "Checkout rate limit exceeded" },
        },
      },
    },
    "/api/v1/orders": {
      get: {
        tags: ["Orders"],
        summary: "List owned orders",
        parameters: identityHeaders,
        responses: { "200": { description: "Orders" } },
      },
    },
    "/api/v1/orders/{id}": {
      get: {
        tags: ["Orders"],
        summary: "Get owned order",
        parameters: [
          ...identityHeaders,
          { in: "path", name: "id", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Order" }, "404": { description: "Not found" } },
      },
    },
    "/api/v1/recommendations/feed": {
      get: {
        tags: ["Recommendations"],
        summary: "Get personalized or cold-start feed",
        security: [{ ClerkBearer: [] }, {}],
        parameters: [
          ...identityHeaders,
          { in: "query", name: "limit", schema: { type: "integer", default: 20 } },
        ],
        responses: { "200": { description: "Recommended products" } },
      },
    },
    "/api/v1/recommendations/cart-upsell": {
      get: {
        tags: ["Recommendations"],
        summary: "Get ranked upsell recommendations for the current cart",
        security: [{ ClerkBearer: [] }, {}],
        parameters: [
          ...identityHeaders,
          { in: "query", name: "limit", schema: { type: "integer", default: 20 } },
        ],
        responses: {
          "200": { description: "Ranked products not already in the cart" },
          "400": { description: "A Clerk user or signed guest identity is required" },
        },
      },
    },
    "/api/v1/recommendations/trending": {
      get: {
        tags: ["Recommendations"],
        summary: "Get trending products",
        responses: { "200": { description: "Trending products" } },
      },
    },
    "/api/v1/recommendations/similar/{id}": {
      get: {
        tags: ["Recommendations"],
        summary: "Get content-similar products",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Similar products" } },
      },
    },
    "/api/v1/recommendations/events": {
      post: {
        tags: ["Recommendations"],
        summary: "Ingest a behavior event",
        security: [{ ClerkBearer: [] }, {}],
        parameters: identityHeaders,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/BehaviorEventInput" },
            },
          },
        },
        responses: { "202": { description: "Accepted" } },
      },
    },
    "/api/v1/shop-staff/products": {
      get: {
        tags: ["Shop Staff"],
        summary: "List staff catalog including inactive products",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "query", name: "page", schema: { type: "integer", minimum: 1 } },
          { in: "query", name: "limit", schema: { type: "integer", minimum: 1, maximum: 100 } },
          { in: "query", name: "search", schema: { type: "string" } },
          {
            in: "query",
            name: "status",
            schema: { type: "string", enum: ["all", "active", "inactive"] },
          },
        ],
        responses: { "200": { description: "Paginated staff catalog" } },
      },
      post: {
        tags: ["Shop Staff"],
        summary: "Create product",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ProductInput" } },
          },
        },
        responses: { "201": { description: "Product created" } },
      },
    },
    "/api/v1/shop-staff/products/{id}": {
      patch: {
        tags: ["Shop Staff"],
        summary: "Update product",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Product updated" } },
      },
      delete: {
        tags: ["Shop Staff"],
        summary: "Soft-delete product",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Product disabled" } },
      },
    },
    "/api/v1/shop-staff/products/{id}/images": {
      post: {
        tags: ["Shop Staff"],
        summary: "Upload and attach one ImageKit product image",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "id", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["image"],
                properties: {
                  image: {
                    type: "string",
                    format: "binary",
                    description: "JPEG, PNG, WebP, or AVIF; maximum 5 MB.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Image uploaded and attached" },
          "409": { description: "Product already has 12 images" },
          "413": { description: "Image exceeds 5 MB" },
          "503": { description: "ImageKit is not configured" },
        },
      },
    },
    "/api/v1/shop-staff/products/{id}/images/{fileId}": {
      delete: {
        tags: ["Shop Staff"],
        summary: "Detach and delete one owned ImageKit product image",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "id", required: true, schema: { type: "string" } },
          { in: "path", name: "fileId", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Image removed" },
          "404": { description: "Product or owned image not found" },
        },
      },
    },
    "/api/v1/shop-staff/categories": {
      post: {
        tags: ["Shop Staff"],
        summary: "Create category",
        security: [{ ClerkBearer: [] }],
        responses: { "201": { description: "Category created" } },
      },
    },
    "/api/v1/shop-staff/categories/{id}": {
      patch: {
        tags: ["Shop Staff"],
        summary: "Update a category",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Category updated" } },
      },
      delete: {
        tags: ["Shop Staff"],
        summary: "Delete an unused category",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Category deleted" },
          "409": { description: "Category is still in use" },
        },
      },
    },
    "/api/v1/shop-staff/coupons": {
      post: {
        tags: ["Shop Staff"],
        summary: "Create coupon",
        security: [{ ClerkBearer: [] }],
        responses: { "201": { description: "Coupon created" } },
      },
    },
    "/api/v1/shop-staff/vouchers": {
      get: {
        tags: ["Shop Staff"],
        summary: "List all managed vouchers",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Paginated vouchers" } },
      },
      post: {
        tags: ["Shop Staff"],
        summary: "Create a scoped voucher",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/VoucherInput" } },
          },
        },
        responses: {
          "201": { description: "Voucher created" },
          "409": { description: "Voucher code already exists" },
        },
      },
    },
    "/api/v1/shop-staff/vouchers/{id}": {
      patch: {
        tags: ["Shop Staff"],
        summary: "Update a managed voucher",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Voucher updated" } },
      },
      delete: {
        tags: ["Shop Staff"],
        summary: "Deactivate a managed voucher",
        security: [{ ClerkBearer: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Voucher deactivated" } },
      },
    },
    "/api/v1/shop-staff/shippers": {
      get: {
        tags: ["Shop Staff"],
        summary: "Search active synchronized shippers",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Paginated shipper directory" } },
      },
    },
    "/api/v1/admin/orders/payment-review": {
      get: {
        tags: ["Admin"],
        summary: "List paid orders awaiting fulfillment or refund review",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Orders requiring payment review" } },
      },
    },
    "/api/v1/shop-staff/orders/{id}/status": {
      patch: {
        tags: ["Shop Staff"],
        summary: "Confirm and prepare an order for pickup",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "id", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ShopOrderStatusUpdateInput" },
            },
          },
        },
        responses: {
          "200": { description: "Order status updated and realtime event emitted" },
          "409": { description: "Invalid lifecycle transition" },
        },
      },
    },
    "/api/v1/admin/orders/{id}/payment-review/resolve": {
      post: {
        tags: ["Admin"],
        summary: "Fulfill a late-paid order or request an idempotent Stripe refund",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "id", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PaymentReviewResolutionInput" },
            },
          },
        },
        responses: {
          "200": { description: "Decision accepted" },
          "409": { description: "Order is not actionable or stock is unavailable" },
          "503": { description: "Stripe is not configured" },
        },
      },
    },
    "/api/v1/shop-staff/orders/{id}/shipper": {
      patch: {
        tags: ["Shop Staff"],
        summary: "Assign an active shipper to an order ready for pickup",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Shipper assigned" } },
      },
    },
    "/api/v1/shop-staff/orders/{id}/refund-request": {
      post: {
        tags: ["Shop Staff"],
        summary: "Request admin approval for an unshipped order refund",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Refund requested" } },
      },
    },
    "/api/v1/shipping/orders": {
      get: {
        tags: ["Shipping"],
        summary: "List orders assigned to the authenticated shipper",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Assigned orders" } },
      },
    },
    "/api/v1/shipping/orders/{id}/status": {
      patch: {
        tags: ["Shipping"],
        summary: "Pick up, deliver, or report failure for an assigned order",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ShipperOrderStatusUpdateInput" },
            },
          },
        },
        responses: { "200": { description: "Delivery status updated" } },
      },
    },
    "/api/v1/admin/users/{clerkId}/role": {
      patch: {
        tags: ["Admin"],
        summary: "Change a synchronized user's application role",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UserRoleUpdateInput" },
            },
          },
        },
        responses: { "200": { description: "Role updated" } },
      },
    },
    "/api/v1/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "Search and paginate synchronized users",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Paginated users" } },
      },
    },
    "/api/v1/admin/orders": {
      get: {
        tags: ["Admin"],
        summary: "Search and filter all orders",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Paginated orders" } },
      },
    },
    "/api/v1/admin/orders/refund-requests": {
      get: {
        tags: ["Admin"],
        summary: "List pending shop refund requests",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Pending refund requests" } },
      },
    },
    "/api/v1/admin/orders/{id}/refund-request/resolve": {
      post: {
        tags: ["Admin"],
        summary: "Approve or reject a shop refund request",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RefundDecisionInput" },
            },
          },
        },
        responses: { "200": { description: "Refund decision applied" } },
      },
    },
    "/api/v1/webhooks/stripe": {
      post: {
        tags: ["Webhooks"],
        summary: "Stripe webhook",
        security: [{ StripeSignature: [] }],
        responses: { "200": { description: "Event processed" } },
      },
    },
    "/api/v1/webhooks/clerk": {
      post: {
        tags: ["Webhooks"],
        summary: "Clerk user synchronization webhook",
        security: [{ ClerkWebhookSignature: [] }],
        responses: { "200": { description: "User projection synchronized" } },
      },
    },
    "/api/v1/auth/me": {
      get: {
        tags: ["System"],
        summary: "Get the authenticated Clerk user and local profile",
        security: [{ ClerkBearer: [] }],
        responses: {
          "200": { description: "Authenticated user" },
          "401": { description: "Authentication required" },
        },
      },
    },
    "/api/v1/account/addresses": {
      get: {
        tags: ["System"],
        summary: "List the authenticated user's saved addresses",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Saved addresses" } },
      },
      post: {
        tags: ["System"],
        summary: "Create a saved address",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AccountAddressInput" },
            },
          },
        },
        responses: {
          "201": { description: "Address created" },
          "409": { description: "Address limit reached" },
        },
      },
    },
    "/api/v1/account/addresses/{addressId}": {
      patch: {
        tags: ["System"],
        summary: "Update an owned saved address",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "addressId", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Address updated" } },
      },
      delete: {
        tags: ["System"],
        summary: "Delete an owned saved address",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "addressId", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Address deleted" } },
      },
    },
    "/api/v1/account/preferences": {
      patch: {
        tags: ["System"],
        summary: "Update category and tag preferences",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AccountPreferencesInput" },
            },
          },
        },
        responses: {
          "200": { description: "Preferences updated" },
          "400": { description: "A category does not exist" },
        },
      },
    },
    "/api/v1/account/wishlist": {
      get: {
        tags: ["System"],
        summary: "List active products saved by the authenticated user",
        security: [{ ClerkBearer: [] }],
        responses: { "200": { description: "Saved products" } },
      },
      post: {
        tags: ["System"],
        summary: "Save an active product",
        security: [{ ClerkBearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId"],
                properties: { productId: { type: "string" } },
              },
            },
          },
        },
        responses: { "201": { description: "Product saved" } },
      },
    },
    "/api/v1/account/wishlist/{productId}": {
      delete: {
        tags: ["System"],
        summary: "Remove a product from the authenticated user's wishlist",
        security: [{ ClerkBearer: [] }],
        parameters: [
          { in: "path", name: "productId", required: true, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Product removed" } },
      },
    },
    "/api/v1/auth/guest-session": {
      post: {
        tags: ["System"],
        summary: "Issue a signed guest identity for cart, checkout, events, and realtime",
        responses: {
          "201": {
            description: "Signed guest session",
            content: {
              "application/json": {
                schema: envelope({
                  type: "object",
                  required: ["sessionId", "sessionToken", "expiresAt"],
                  properties: {
                    sessionId: { type: "string", format: "uuid" },
                    sessionToken: { type: "string" },
                    expiresAt: { type: "string", format: "date-time" },
                  },
                }),
              },
            },
          },
        },
      },
    },
    "/api/v1/auth/merge-guest-cart": {
      post: {
        tags: ["Cart"],
        summary: "Merge the previous guest cart into the authenticated Clerk user cart",
        security: [{ ClerkBearer: [] }],
        parameters: [{
          in: "header",
          name: "x-session-id",
          required: true,
          schema: { type: "string" },
        }],
        responses: {
          "200": { description: "Merged cart" },
          "409": {
            description:
              "Atomic merge rejected because a combined line exceeds available stock",
          },
        },
      },
    },
  },
} as const;
