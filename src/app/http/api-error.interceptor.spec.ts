import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiErrorStore } from '@amk/core-error';
import { AUTH_API } from '@amk/domain-auth-api';
import { provideTestAuth } from '@amk/shared-testing';
import { apiErrorInterceptor } from './api-error.interceptor';

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let store: ApiErrorStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        ...provideTestAuth(),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ApiErrorStore);
  });

  afterEach(() => controller.verify());

  it('присваивает запросу traceId', async () => {
    const result = firstValueFrom(http.get('/api/users'));
    const request = controller.expectOne('/api/users');

    expect(request.request.headers.get('X-Trace-Id')).toBeTruthy();

    request.flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('сохраняет ошибку backend с кодом и traceId сервера', async () => {
    const result = firstValueFrom(http.get('/api/users'));
    controller.expectOne('/api/users').flush(
      { error: { code: 'PERMISSION_DENIED', message: 'Недостаточно прав' } },
      {
        status: 403,
        statusText: 'Forbidden',
        headers: { 'X-Trace-Id': 'server-trace' },
      },
    );

    await expect(result).rejects.toMatchObject({ code: 'PERMISSION_DENIED', traceId: 'server-trace' });
    expect(store.lastError()).toMatchObject({
      code: 'PERMISSION_DENIED',
      status: 403,
      message: 'Недостаточно прав',
      traceId: 'server-trace',
      url: '/api/users',
    });
  });

  it('после 401 обновляет сессию и повторяет запрос один раз', async () => {
    const auth = TestBed.inject(AUTH_API);
    await auth.login({ email: 'test@amk.local', password: 'secret' });
    const refresh = vi.spyOn(auth, 'refresh');
    const logout = vi.spyOn(auth, 'logout');

    const result = firstValueFrom(http.get<{ ok: boolean }>('/api/protected'));
    controller
      .expectOne('/api/protected')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Сессия истекла' } },
        { status: 401, statusText: 'Unauthorized' },
      );

    await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    const retry = controller.expectOne('/api/protected');
    expect(retry.request.headers.get('X-Auth-Retry')).toBe('1');
    retry.flush({ ok: true });

    await expect(result).resolves.toEqual({ ok: true });
    expect(logout).not.toHaveBeenCalled();
  });

  it('после повторного 401 завершает сессию и уводит на вход', async () => {
    const auth = TestBed.inject(AUTH_API);
    await auth.login({ email: 'test@amk.local', password: 'secret' });
    const refresh = vi.spyOn(auth, 'refresh');
    const logout = vi.spyOn(auth, 'logout');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const result = firstValueFrom(http.get('/api/protected'));
    controller
      .expectOne('/api/protected')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Сессия истекла' } },
        { status: 401, statusText: 'Unauthorized' },
      );

    await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    controller
      .expectOne('/api/protected')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Сессия истекла' } },
        { status: 401, statusText: 'Unauthorized' },
      );

    await expect(result).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: router.url } });
  });

  it('при неудачном refresh не повторяет запрос', async () => {
    const auth = TestBed.inject(AUTH_API);
    await auth.login({ email: 'test@amk.local', password: 'secret' });
    vi.spyOn(auth, 'refresh').mockRejectedValue(new Error('Нет cookie'));
    const logout = vi.spyOn(auth, 'logout');
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const result = firstValueFrom(http.get('/api/protected'));
    controller
      .expectOne('/api/protected')
      .flush(
        { error: { code: 'UNAUTHENTICATED', message: 'Сессия истекла' } },
        { status: 401, statusText: 'Unauthorized' },
      );

    await expect(result).rejects.toMatchObject({ status: 401 });
    controller.expectNone('/api/protected');
    expect(logout).toHaveBeenCalledOnce();
  });
});
