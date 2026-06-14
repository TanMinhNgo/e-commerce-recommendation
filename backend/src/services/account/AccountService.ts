import { Category } from "../../models/shop/Category.js";
import { Product } from "../../models/shop/Product.js";
import { User } from "../../models/user/User.js";
import type {
  AccountAddressInput,
  AccountAddressUpdate,
  AccountPreferences,
} from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";

const maximumAddressCount = 10;

export class AccountService {
  public constructor(
    private readonly userModel = User,
    private readonly productModel = Product,
    private readonly categoryModel = Category,
  ) {}

  public async listAddresses(clerkId: string) {
    const user = await this.requireUser(clerkId);
    return user.addresses;
  }

  public async createAddress(clerkId: string, input: AccountAddressInput) {
    const user = await this.requireUser(clerkId);
    if (user.addresses.length >= maximumAddressCount) {
      throw new AppError(
        409,
        "ADDRESS_LIMIT_REACHED",
        `An account can store at most ${maximumAddressCount} addresses`,
      );
    }
    const shouldBeDefault = input.isDefault || user.addresses.length === 0;
    if (shouldBeDefault) {
      for (const address of user.addresses) {
        address.isDefault = false;
      }
    }
    user.addresses.push({ ...input, isDefault: shouldBeDefault });
    await user.save();
    return user.addresses.at(-1);
  }

  public async updateAddress(
    clerkId: string,
    addressId: string,
    input: AccountAddressUpdate,
  ) {
    const user = await this.requireUser(clerkId);
    const address = user.addresses.id(addressId);
    if (!address) {
      throw new AppError(404, "ADDRESS_NOT_FOUND", "Address not found");
    }
    if (input.isDefault) {
      for (const candidate of user.addresses) {
        candidate.isDefault = false;
      }
    }
    address.set(input);
    if (!user.addresses.some((candidate) => candidate.isDefault)) {
      address.isDefault = true;
    }
    await user.save();
    return address;
  }

  public async removeAddress(clerkId: string, addressId: string) {
    const user = await this.requireUser(clerkId);
    const address = user.addresses.id(addressId);
    if (!address) {
      throw new AppError(404, "ADDRESS_NOT_FOUND", "Address not found");
    }
    const wasDefault = address.isDefault;
    address.deleteOne();
    if (wasDefault && user.addresses[0]) {
      user.addresses[0].isDefault = true;
    }
    await user.save();
    return { addressId };
  }

  public async updatePreferences(clerkId: string, input: AccountPreferences) {
    const categoryCount = await this.categoryModel.countDocuments({
      _id: { $in: input.categories },
    });
    if (categoryCount !== input.categories.length) {
      throw new AppError(
        400,
        "INVALID_PREFERENCE_CATEGORY",
        "One or more preferred categories do not exist",
      );
    }
    const user = await this.userModel
      .findOneAndUpdate(
        { clerkId, deletedAt: null },
        { $set: { preferences: input } },
        { new: true, runValidators: true },
      )
      .lean()
      .exec();
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    return user.preferences;
  }

  public async listWishlist(clerkId: string) {
    const user = await this.userModel
      .findOne({ clerkId, deletedAt: null })
      .select("savedProductIds")
      .lean()
      .exec();
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    const products = await this.productModel
      .find({ _id: { $in: user.savedProductIds }, isActive: true })
      .lean()
      .exec();
    const order = new Map(
      user.savedProductIds.map((productId, index) => [String(productId), index]),
    );
    return products.sort(
      (left, right) =>
        (order.get(String(left._id)) ?? 0) - (order.get(String(right._id)) ?? 0),
    );
  }

  public async addWishlistItem(clerkId: string, productId: string) {
    const product = await this.productModel.findOne({ _id: productId, isActive: true })
      .lean()
      .exec();
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Active product not found");
    }
    const user = await this.userModel.findOneAndUpdate(
      { clerkId, deletedAt: null },
      { $addToSet: { savedProductIds: productId } },
      { new: true, runValidators: true },
    );
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    return product;
  }

  public async removeWishlistItem(clerkId: string, productId: string) {
    const user = await this.userModel.findOneAndUpdate(
      { clerkId, deletedAt: null },
      { $pull: { savedProductIds: productId } },
      { new: true, runValidators: true },
    );
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    return { productId };
  }

  private async requireUser(clerkId: string) {
    const user = await this.userModel.findOne({ clerkId, deletedAt: null }).exec();
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    return user;
  }
}
