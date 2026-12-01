import { TestBed } from '@angular/core/testing';

import { ApiErrorStore } from '@amk/core-error';
import { provideTestApp } from '@amk/shared-testing';
import { AccessFeedbackService } from '@amk/shared-ui-feedback';
import { ApiErrorReporter } from './api-error.reporter';

describe('ApiErrorReporter', () => {
  it('показывает сообщение об ошибке с traceId', () => {
    TestBed.configureTestingModule({ providers: [provideTestApp()] });
    const feedback = TestBed.inject(AccessFeedbackService);
    const error = vi.spyOn(feedback, 'error');
    TestBed.inject(ApiErrorReporter);

    TestBed.inject(ApiErrorStore).report({
      code: 'PERMISSION_DENIED',
      status: 403,
      message: 'Недостаточно прав',
      traceId: 'trace-42',
      url: '/api/users',
    });
    TestBed.tick();

    expect(error).toHaveBeenCalledWith('api.error.PERMISSION_DENIED', { traceId: 'trace-42' });
  });
});
