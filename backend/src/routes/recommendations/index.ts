import { Router } from "express";
import type { EventController } from "../../controllers/recommendations/EventController.js";
import type { RecommendationController } from "../../controllers/recommendations/RecommendationController.js";
import { validateBody } from "../../middleware/validate.js";
import { clientBehaviorEventInputSchema } from "../../types/schemas.js";

export const createRecommendationRouter = (
  recommendationController: RecommendationController,
  eventController: EventController,
): Router => {
  const router = Router();
  router.get("/feed", recommendationController.feed);
  router.get("/trending", recommendationController.trending);
  router.get("/similar/:id", recommendationController.similar);
  router.get("/cart-upsell", recommendationController.cartUpsell);
  router.post("/events", validateBody(clientBehaviorEventInputSchema), eventController.ingest);
  return router;
};
