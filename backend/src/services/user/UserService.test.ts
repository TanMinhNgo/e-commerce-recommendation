import { describe, expect, it, vi } from "vitest";
import { User } from "../../models/user/User.js";
import { UserService } from "./UserService.js";

describe("UserService", () => {
  it("lists only active shipper projections with pagination", async () => {
    const exec = vi.fn().mockResolvedValue([
      {
        clerkId: "shipper_1",
        email: "shipper@example.com",
        role: "shipper",
      },
    ]);
    const limit = vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec }) });
    const skip = vi.fn().mockReturnValue({ limit });
    const sort = vi.fn().mockReturnValue({ skip });
    const select = vi.fn().mockReturnValue({ sort });
    const find = vi.fn().mockReturnValue({ select });
    const countExec = vi.fn().mockResolvedValue(1);
    const countDocuments = vi.fn().mockReturnValue({ exec: countExec });
    const userModel = { find, countDocuments } as unknown as typeof User;
    const service = new UserService(userModel);

    await expect(
      service.listShippers({ page: 1, limit: 20, search: "shipper" }),
    ).resolves.toMatchObject({
      items: [{ clerkId: "shipper_1", role: "shipper" }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    expect(find).toHaveBeenCalledWith({
      deletedAt: null,
      role: "shipper",
      $or: expect.arrayContaining([
        { email: { $regex: "shipper", $options: "i" } },
      ]),
    });
  });
});
