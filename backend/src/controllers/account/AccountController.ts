import type { RequestHandler } from "express";
import type { AccountService } from "../../services/account/AccountService.js";
import { objectIdSchema } from "../../types/schemas.js";
import { getAuthenticatedUserId } from "../../utils/requestIdentity.js";
import { sendSuccess } from "../../utils/response.js";

export class AccountController {
  public constructor(private readonly accountService: AccountService) {}

  public readonly listAddresses: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.listAddresses(getAuthenticatedUserId(request)),
    );
  };

  public readonly createAddress: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.createAddress(
        getAuthenticatedUserId(request),
        request.body,
      ),
      null,
      201,
    );
  };

  public readonly updateAddress: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.updateAddress(
        getAuthenticatedUserId(request),
        objectIdSchema.parse(request.params.addressId),
        request.body,
      ),
    );
  };

  public readonly removeAddress: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.removeAddress(
        getAuthenticatedUserId(request),
        objectIdSchema.parse(request.params.addressId),
      ),
    );
  };

  public readonly updatePreferences: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.updatePreferences(
        getAuthenticatedUserId(request),
        request.body,
      ),
    );
  };

  public readonly listWishlist: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.listWishlist(getAuthenticatedUserId(request)),
    );
  };

  public readonly addWishlistItem: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.addWishlistItem(
        getAuthenticatedUserId(request),
        request.body.productId,
      ),
      null,
      201,
    );
  };

  public readonly removeWishlistItem: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.accountService.removeWishlistItem(
        getAuthenticatedUserId(request),
        objectIdSchema.parse(request.params.productId),
      ),
    );
  };
}
