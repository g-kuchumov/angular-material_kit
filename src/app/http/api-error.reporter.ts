import { effect, inject, Injectable } from '@angular/core';

import { apiErrorKey, ApiErrorStore } from '@amk/core-error';
import { AccessFeedbackService } from '@amk/shared-ui-feedback';

/**
 * Мост между store ошибок и UI: сам store не зависит от Material.
 * Репортер живёт в слое приложения и подключается один раз при старте.
 */
@Injectable({ providedIn: 'root' })
export class ApiErrorReporter {
  private readonly store = inject(ApiErrorStore);

  private readonly feedback = inject(AccessFeedbackService);

  constructor() {
    effect(() => {
      const error = this.store.lastError();
      if (error) {
        this.feedback.error(apiErrorKey(error), { traceId: error.traceId });
      }
    });
  }
}
