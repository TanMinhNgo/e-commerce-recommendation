import { Order } from "../../models/shop/Order.js";
import type { CartIdentity } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";

export class OrderService {
  public constructor(private readonly orderModel = Order) {}

  /** Lists orders owned by the current user or guest session. */
  public async list(identity: CartIdentity) {
    return this.orderModel.find(this.ownerFilter(identity)).sort({ createdAt: -1 }).lean().exec();
  }

  /** Returns an owned order by id. */
  public async get(identity: CartIdentity, id: string) {
    const order = await this.orderModel
      .findOne({ _id: id, ...this.ownerFilter(identity) })
      .lean()
      .exec();
    if (!order) {
      throw new AppError(404, "ORDER_NOT_FOUND", "Order not found");
    }
    return order;
  }

  private ownerFilter(identity: CartIdentity): { userId: string } | { sessionId: string } {
    return identity.userId ? { userId: identity.userId } : { sessionId: identity.sessionId ?? "" };
  }
}
