import { BehaviorEvent } from "../../models/recommendations/BehaviorEvent.js";
import { Product } from "../../models/shop/Product.js";
import type { BehaviorEventInput } from "../../types/schemas.js";

const eventWeights: Record<BehaviorEventInput["type"], number> = {
  view: 1,
  click: 2,
  like: 5,
  purchase: 10,
  search: 1,
  addToCart: 4,
};

export class EventService {
  public constructor(
    private readonly eventModel = BehaviorEvent,
    private readonly productModel = Product,
  ) {}

  /** Persists a behavior event and updates the product's lightweight popularity signal. */
  public async ingest(input: BehaviorEventInput) {
    const event = await this.eventModel.create({
      type: input.type,
      metadata: input.metadata,
      timestamp: new Date(),
      ...(input.userId === undefined ? {} : { userId: input.userId }),
      ...(input.sessionId === undefined ? {} : { sessionId: input.sessionId }),
      ...(input.productId === undefined ? {} : { productId: input.productId }),
    });
    if (input.productId) {
      await this.productModel
        .updateOne(
          { _id: input.productId },
          { $inc: { popularityScore: eventWeights[input.type] } },
        )
        .exec();
    }
    return event;
  }

  /** Records an event without delaying the caller and logs failures through the supplied callback. */
  public ingestAsync(input: BehaviorEventInput, onError: (error: unknown) => void): void {
    void this.ingest(input).catch(onError);
  }
}
