import type { WebhookEvent } from "@clerk/express/webhooks";
import { clerkClient } from "@clerk/express";
import { isClerkConfigured } from "../../config/env.js";
import { User } from "../../models/user/User.js";
import { actorRoleSchema, type ActorRole } from "../../types/actor.js";
import { AppError } from "../../utils/AppError.js";

export class UserService {
  public constructor(private readonly userModel = User) {}

  /** Upserts or soft-deletes the local user projection from a verified Clerk webhook. */
  public async syncWebhook(event: WebhookEvent): Promise<void> {
    if (event.type === "user.deleted") {
      if (event.data.id) {
        await this.userModel.updateOne(
          { clerkId: event.data.id },
          { deletedAt: new Date() },
        );
      }
      return;
    }
    if (event.type !== "user.created" && event.type !== "user.updated") {
      return;
    }

    const primaryEmail = event.data.email_addresses.find(
      (email) => email.id === event.data.primary_email_address_id,
    )?.email_address;
    const metadataRole = actorRoleSchema.safeParse(event.data.public_metadata.role);
    await this.userModel.findOneAndUpdate(
      { clerkId: event.data.id },
      {
        clerkId: event.data.id,
        email: primaryEmail,
        firstName: event.data.first_name,
        lastName: event.data.last_name,
        imageUrl: event.data.image_url,
        ...(metadataRole.success ? { role: metadataRole.data } : {}),
        deletedAt: null,
      },
      { upsert: true, runValidators: true },
    );
  }

  /** Returns the local profile projection for an authenticated Clerk user. */
  public async getByClerkId(clerkId: string) {
    return this.userModel.findOne({ clerkId, deletedAt: null }).lean().exec();
  }

  /** Updates a synchronized user's application role. */
  public async updateRole(clerkId: string, role: ActorRole) {
    if (isClerkConfigured) {
      await clerkClient.users.updateUserMetadata(clerkId, {
        publicMetadata: { role },
      });
    }
    const user = await this.userModel
      .findOneAndUpdate(
        { clerkId, deletedAt: null },
        { $set: { role } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found");
    }
    return user;
  }
}
