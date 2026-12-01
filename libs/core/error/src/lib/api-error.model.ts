import { HttpErrorResponse } from '@angular/common/http';

/** Коды из backend-контракта; клиент только сопоставляет их с понятными сообщениями. */
export const API_ERROR_CODES = [
  'UNAUTHENTICATED',
  'PERMISSION_DENIED',
  'DEPARTMENT_SCOPE_DENIED',
  'BRANCH_SCOPE_DENIED',
  'SOD_CONFLICT',
  'SELF_APPROVAL',
  'REQUEST_ALREADY_DECIDED',
  'IMMUTABLE_PERMISSION',
  'EMAIL_ALREADY_EXISTS',
  'SELF_MUTATION_DENIED',
  'NOT_FOUND',
  'BRANCH_SCOPE_ALL_REQUIRES_DUAL_CONTROL',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiError {
  readonly code: ApiErrorCode | 'UNKNOWN';
  readonly status: number;
  readonly message: string;
  readonly traceId: string;
  readonly url: string;
  readonly details?: Record<string, unknown>;
}

/** Error-обёртка для RxJS: код и traceId остаются доступны подписчику. */
export class ApiErrorException extends Error {
  public readonly apiError: ApiError;
  public readonly code: ApiError['code'];
  public readonly status: number;
  public readonly traceId: string;
  public readonly url: string;
  public readonly details?: Record<string, unknown>;

  constructor(apiError: ApiError) {
    super(apiError.message || apiError.code);
    this.name = 'ApiErrorException';
    this.apiError = apiError;
    this.code = apiError.code;
    this.status = apiError.status;
    this.traceId = apiError.traceId;
    this.url = apiError.url;
    this.details = apiError.details;
  }
}

interface ApiErrorBody {
  readonly error?: {
    readonly code?: unknown;
    readonly message?: unknown;
    readonly details?: Record<string, unknown>;
  };
}

/** Нормализует ответ backend к единому виду; traceId нужен для склейки логов. */
export function normalizeApiError(error: unknown, traceId: string, url = ''): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { code: 'UNKNOWN', status: 0, message: '', traceId, url };
  }

  const body = (error.error ?? {}) as ApiErrorBody;
  const code = body.error?.code;

  return {
    code: API_ERROR_CODES.includes(code as ApiErrorCode) ? (code as ApiErrorCode) : 'UNKNOWN',
    status: error.status,
    message: typeof body.error?.message === 'string' ? body.error.message : error.message,
    traceId: error.headers.get('X-Trace-Id') ?? traceId,
    url: error.url ?? url,
    details: body.error?.details,
  };
}

/** Ключ перевода сообщения; сообщения живут только в публичных i18n-файлах. */
export function apiErrorKey(error: ApiError): string {
  return `api.error.${error.code}`;
}
