import ky, {
  type Input,
  type KyInstance,
  type Options,
} from "ky";
import { ApiError } from "@/lib/apiError";
import { clientEnv } from "@/lib/env";
import {
  guestSessionManager,
  type GuestSessionManager,
} from "@/lib/guestSession";
import type {
  ApiErrorBody,
  ApiErrorEnvelope,
  ApiMeta,
  ApiSuccess,
} from "@/types/api";

type ClerkTokenGetter = () => Promise<string | null>;

interface ApiClientOptions {
  apiUrl: string;
  client?: KyInstance;
  getClerkToken?: ClerkTokenGetter;
  guestSessions?: GuestSessionManager;
}

const noClerkToken: ClerkTokenGetter = () => Promise.resolve(null);

let clerkTokenGetter: ClerkTokenGetter = noClerkToken;

export const setClerkTokenGetter = (getter: ClerkTokenGetter): (() => void) => {
  clerkTokenGetter = getter;
  return () => {
    if (clerkTokenGetter === getter) {
      clerkTokenGetter = noClerkToken;
    }
  };
};

const isMutation = (method: string): boolean =>
  !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());

const isErrorBody = (value: unknown): value is ApiErrorBody => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<ApiErrorBody>;
  return typeof candidate.code === "string" && typeof candidate.message === "string";
};

const getRequestId = (response: Response): string | undefined =>
  response.headers.get("x-request-id") ?? undefined;

const createHeaders = (init: Options["headers"]): Headers => {
  const headers = new Headers();
  if (!init) {
    return headers;
  }

  if (init instanceof Headers) {
    init.forEach((value, key) => headers.set(key, value));
    return headers;
  }

  if (Array.isArray(init)) {
    for (const [key, value] of init) {
      headers.set(key, value);
    }
    return headers;
  }

  for (const [key, value] of Object.entries(init)) {
    if (value !== undefined) {
      headers.set(key, value);
    }
  }
  return headers;
};

export const createApiClient = ({
  apiUrl,
  client = ky.create({ prefix: apiUrl, throwHttpErrors: false }),
  getClerkToken = noClerkToken,
  guestSessions = guestSessionManager,
}: ApiClientOptions) => {
  const request = async <
    TData,
    TMeta extends ApiMeta = ApiMeta,
  >(
    input: Input,
    options: Options = {},
  ): Promise<ApiSuccess<TData, TMeta>> => {
    const headers = createHeaders(options.headers);
    if (!headers.has("authorization")) {
      const clerkToken = await getClerkToken();
      if (clerkToken) {
        headers.set("authorization", `Bearer ${clerkToken}`);
      }
    }

    if (!headers.has("authorization") && !headers.has("x-session-id")) {
      const guestSession = await guestSessions.getValidSession();
      headers.set("x-session-id", guestSession.sessionToken);
    }

    const method = options.method ?? "GET";
    if (isMutation(method) && !headers.has("x-request-id")) {
      headers.set("x-request-id", crypto.randomUUID());
    }

    const response = await client(input, { ...options, headers });
    const requestId = getRequestId(response);
    const payload = await response.json<unknown>();

    if (!response.ok) {
      const envelope = payload as Partial<ApiErrorEnvelope>;
      const error = isErrorBody(envelope.error)
        ? envelope.error
        : {
            code: "HTTP_ERROR",
            message: `Request failed with status ${String(response.status)}`,
          };
      throw new ApiError(response.status, error, requestId);
    }

    const envelope = payload as ApiSuccess<TData, TMeta>;
    return {
      ...envelope,
      meta: {
        ...(envelope.meta ?? {}),
        ...(requestId ? { requestId } : {}),
      } as TMeta,
    };
  };

  return { request };
};

export const apiClient = createApiClient({
  apiUrl: clientEnv.VITE_API_URL,
  getClerkToken: () => clerkTokenGetter(),
});
