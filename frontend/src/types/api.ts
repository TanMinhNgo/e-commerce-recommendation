export interface ApiMeta {
  requestId?: string;
}

export interface ApiSuccess<TData, TMeta extends ApiMeta = ApiMeta> {
  data: TData;
  meta: TMeta | null;
  error: null;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorEnvelope {
  data: null;
  meta: ApiMeta | null;
  error: ApiErrorBody;
}
