import { describe, expect, it } from "vitest";
import { buildIKUrl } from "@/utils/buildIKUrl";

describe("buildIKUrl", () => {
  it("adds the required thumbnail transform", () => {
    expect(
      buildIKUrl("https://ik.imagekit.io/shop/product.jpg", {
        width: 400,
        quality: 80,
        format: "auto",
      }),
    ).toBe(
      "https://ik.imagekit.io/shop/product.jpg?tr=w-400,q-80,f-auto",
    );
  });

  it("preserves existing query parameters for zoom images", () => {
    expect(
      buildIKUrl("https://ik.imagekit.io/shop/product.jpg?v=1", {
        width: 1200,
        quality: 90,
      }),
    ).toContain("&tr=w-1200,q-90");
  });
});
