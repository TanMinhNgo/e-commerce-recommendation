import { describe, expect, it } from "vitest";
import { validateReviewFiles } from "@/features/reviews/utils/reviewFiles";

const imageFile = (
  name: string,
  type = "image/jpeg",
  size = 1024,
): File => new File([new Uint8Array(size)], name, { type });

describe("validateReviewFiles", () => {
  it("accepts supported images within the count and size limits", () => {
    const files = [
      imageFile("one.jpg"),
      imageFile("two.webp", "image/webp"),
    ];

    expect(validateReviewFiles(files, 4)).toEqual({ accepted: files });
  });

  it("rejects adding more than six images in total", () => {
    const result = validateReviewFiles([imageFile("extra.jpg")], 6);

    expect(result.accepted).toEqual([]);
    expect(result.error).toContain("0 ảnh");
  });

  it("rejects unsupported image types", () => {
    const result = validateReviewFiles(
      [imageFile("vector.svg", "image/svg+xml")],
      0,
    );

    expect(result.accepted).toEqual([]);
    expect(result.error).toContain("JPEG");
  });

  it("rejects images larger than five megabytes", () => {
    const result = validateReviewFiles(
      [imageFile("large.jpg", "image/jpeg", 5 * 1024 * 1024 + 1)],
      0,
    );

    expect(result.accepted).toEqual([]);
    expect(result.error).toContain("5 MB");
  });
});
