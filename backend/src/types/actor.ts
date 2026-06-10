import type { Request } from "express";
import { z } from "zod";

export const actorRoleSchema = z.enum([
  "customer",
  "shop_staff",
  "shipper",
  "admin",
]);

export type ActorRole = z.infer<typeof actorRoleSchema>;

export interface RequestActor {
  userId: string;
  role: ActorRole;
}

export const getRequestActor = (request: Request): RequestActor =>
  request.res?.locals.actor as RequestActor;
