import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import { ApiErrorException, apiErrorKey, normalizeApiError } from './api-error.model';

describe('normalizeApiError', () => {
  it('извлекает код, сообщение и traceId из формата ошибки backend', () => {
    const response = new HttpErrorResponse({
      status: 403,
      url: '/api/students',
      headers: new HttpHeaders({ 'X-Trace-Id': 'server-trace' }),
      error: {
        error: {
          code: 'BRANCH_SCOPE_DENIED',
          message: 'Нет доступа ко всем филиалам',
          details: { deniedBranchIds: ['b-msk'] },
        },
      },
    });

    const error = normalizeApiError(response, 'client-trace');

    expect(error).toMatchObject({
      code: 'BRANCH_SCOPE_DENIED',
      status: 403,
      message: 'Нет доступа ко всем филиалам',
      traceId: 'server-trace',
      url: '/api/students',
      details: { deniedBranchIds: ['b-msk'] },
    });
    expect(apiErrorKey(error)).toBe('api.error.BRANCH_SCOPE_DENIED');
  });

  it('использует локальный traceId, если сервер его не вернул', () => {
    const response = new HttpErrorResponse({ status: 500, error: { error: { code: 'UNEXPECTED' } } });

    const error = normalizeApiError(response, 'client-trace', '/api/users');

    expect(error.code).toBe('UNKNOWN');
    expect(error.traceId).toBe('client-trace');
    expect(error.url).toBe('/api/users');
  });

  it('не падает на не-HTTP ошибках', () => {
    expect(normalizeApiError(new Error('boom'), 'client-trace')).toMatchObject({
      code: 'UNKNOWN',
      status: 0,
      traceId: 'client-trace',
    });
  });

  it('оборачивает ошибку в Error для RxJS', () => {
    const wrapped = new ApiErrorException(normalizeApiError(new Error('boom'), 'client-trace'));

    expect(wrapped).toBeInstanceOf(Error);
    expect(wrapped).toMatchObject({ code: 'UNKNOWN', traceId: 'client-trace' });
  });
});
