type ApiEnvelope<T> = {
  data: T | null;
  meta: Record<string, unknown> | null;
  error: { code: string; message: string; details?: unknown } | null;
};

export class ApiError extends Error {
  public constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export const apiRequest = async <T>(
  path: string,
  token: string,
  init?: RequestInit,
  options?: { allowNull?: boolean },
): Promise<T> => {
  if (!apiUrl) {
    throw new ApiError('Missing EXPO_PUBLIC_API_URL', 0, 'API_URL_MISSING');
  }
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
    const envelope = (await response.json()) as ApiEnvelope<T>;
    if (!response.ok || envelope.error || (envelope.data === null && !options?.allowNull)) {
      throw new ApiError(
        envelope.error?.message ?? `Request failed with status ${response.status}`,
        response.status,
        envelope.error?.code ?? 'REQUEST_FAILED',
        envelope.error?.details,
      );
    }
    return envelope.data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Không thể kết nối máy chủ.', 0, 'NETWORK_ERROR');
  }
};
