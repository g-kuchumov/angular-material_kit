import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  PartialMatchRouteSnapshot,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
} from '@angular/router';

import { ACCESS_API } from '@amk/domain-access-api';
import { AUTH_API } from '@amk/domain-auth-api';
import { provideTestApp } from '@amk/shared-testing';
import { AccessFeedbackService } from '@amk/shared-ui-feedback';
import { authGuard, permissionGuard } from './index';

function urlOf(result: unknown): string {
  return result instanceof UrlTree ? result.toString() : '';
}

describe('guards', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/access/roles' } as RouterStateSnapshot;
  const matchRoute = {} as Route;
  const segments: UrlSegment[] = [];
  const snapshot = {} as PartialMatchRouteSnapshot;

  const feedback = {
    navigationDenied: vi.fn<() => Promise<void>>(),
    mutationDenied: vi.fn<() => void>(),
  };

  beforeEach(async () => {
    feedback.navigationDenied.mockReset().mockResolvedValue(undefined);
    feedback.mutationDenied.mockReset();

    await TestBed.configureTestingModule({
      providers: [provideTestApp(), { provide: AccessFeedbackService, useValue: feedback }],
    }).compileComponents();
  });

  it('authGuard пускает только аутентифицированного пользователя', async () => {
    const denied = await TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(urlOf(denied)).toContain('/login');
    expect(urlOf(denied)).toContain('returnUrl');

    await TestBed.inject(AUTH_API).login({ email: 'test@amk.local', password: 'secret' });

    expect(await TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);
  });

  it('истёкшая сессия обновляется перед навигацией', async () => {
    const auth = TestBed.inject(AUTH_API);
    await auth.login({ email: 'test@amk.local', password: 'secret' });
    vi.spyOn(auth, 'session').mockReturnValue({
      userId: 'test-user',
      departmentId: 'it',
      issuedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-01T00:15:00.000Z',
    });
    const refresh = vi.spyOn(auth, 'refresh');

    expect(await TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('при неудачном refresh гард завершает сессию и возвращает на вход', async () => {
    const auth = TestBed.inject(AUTH_API);
    await auth.login({ email: 'test@amk.local', password: 'secret' });
    vi.spyOn(auth, 'session').mockReturnValue({
      userId: 'test-user',
      departmentId: 'it',
      issuedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-01T00:15:00.000Z',
    });
    vi.spyOn(auth, 'refresh').mockRejectedValue(new Error('Нет cookie'));
    const logout = vi.spyOn(auth, 'logout');

    const denied = await TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(urlOf(denied)).toContain('/login');
    expect(urlOf(denied)).toContain('returnUrl');
    expect(logout).toHaveBeenCalledOnce();
  });

  it('permissionGuard без сессии уводит на вход', async () => {
    const guard = permissionGuard('audit:read');

    const result = await TestBed.runInInjectionContext(() => guard(matchRoute, segments, snapshot));

    expect(urlOf(result)).toContain('/login');
  });

  it('permissionGuard проверяет право и скоуп отдела', async () => {
    await TestBed.inject(AUTH_API).login({ email: 'test@amk.local', password: 'secret' });
    const guard = permissionGuard('roles:read');

    const denied = await TestBed.runInInjectionContext(() => guard(matchRoute, segments, snapshot));
    expect(urlOf(denied)).toContain('/forbidden');
    expect(feedback.navigationDenied).toHaveBeenCalledOnce();

    const access = TestBed.inject(ACCESS_API);
    const request = await access.assignRole({
      userId: 'test-user',
      roleId: 'r-auditor',
      scope: 'global',
      reason: 'тест гарда',
    });
    await access.approveRequest(request.id);

    const granted = await TestBed.runInInjectionContext(() => guard(matchRoute, segments, snapshot));
    expect(granted).toBe(true);
  });

  it('при отказе внутри приложения показывает окно и остаётся на текущей странице', async () => {
    await TestBed.inject(AUTH_API).login({ email: 'test@amk.local', password: 'secret' });

    const router = TestBed.inject(Router);
    Object.defineProperty(router, 'currentNavigation', {
      configurable: true,
      value: () => ({ previousNavigation: {} }) as unknown as ReturnType<Router['currentNavigation']>,
    });

    const guard = permissionGuard('roles:read');
    const result = await TestBed.runInInjectionContext(() => guard(matchRoute, segments, snapshot));

    expect(result).toBe(false);
    expect(feedback.navigationDenied).toHaveBeenCalledOnce();
  });
});
