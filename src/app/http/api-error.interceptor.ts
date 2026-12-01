import { HttpEvent, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, Observable, switchMap, throwError } from 'rxjs';

import { ApiError, ApiErrorException, ApiErrorStore, normalizeApiError } from '@amk/core-error';
import { AUTH_API } from '@amk/domain-auth-api';

const TRACE_HEADER = 'X-Trace-Id';

/** Повтор после обновления сессии разрешён только один раз, чтобы не зациклиться на 401. */
const RETRY_HEADER = 'X-Auth-Retry';

/**
 * Единая точка обработки HTTP-ошибок: traceId, нормализация и один refresh
 * при истёкшей сессии. Сообщение показывает ApiErrorReporter, а не сам interceptor.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AUTH_API);
  const router = inject(Router);
  const store = inject(ApiErrorStore);

  const traceId = request.headers.get(TRACE_HEADER) ?? crypto.randomUUID();

  const expireSession = (error: ApiError) => {
    void auth.logout();
    store.report(error);
    void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    return throwError(() => new ApiErrorException(error));
  };

  const send = (req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> =>
    next(req).pipe(
      catchError((error: unknown) => {
        const apiError = normalizeApiError(error, traceId, req.url);

        if (apiError.status === 401) {
          if (!req.headers.has(RETRY_HEADER) && auth.isAuthenticated()) {
            return from(auth.refresh()).pipe(
              catchError(() => expireSession(apiError)),
              switchMap(() => send(req.clone({ setHeaders: { [RETRY_HEADER]: '1' } }))),
            );
          }

          return expireSession(apiError);
        }

        store.report(apiError);
        return throwError(() => new ApiErrorException(apiError));
      }),
    );

  return send(request.clone({ setHeaders: { [TRACE_HEADER]: traceId } }));
};
