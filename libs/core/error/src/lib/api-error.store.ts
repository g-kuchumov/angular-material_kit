import { Injectable, signal } from '@angular/core';

import { ApiError } from './api-error.model';

/**
 * Последняя нормализованная ошибка API. Store не показывает snackbar сам:
 * способ сообщения выбирает слой композиции через AccessFeedbackService.
 */
@Injectable({ providedIn: 'root' })
export class ApiErrorStore {
  private readonly errorState = signal<ApiError | null>(null);

  public readonly lastError = this.errorState.asReadonly();

  public report(error: ApiError): void {
    this.errorState.set(error);
  }

  public clear(): void {
    this.errorState.set(null);
  }
}
