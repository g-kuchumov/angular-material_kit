import { routes } from './app.routes';

describe('app.routes', () => {
  const shell = routes.find((route) => route.path === '' && route.component);
  const testRoute = shell?.children?.find((route) => route.path === 'test');

  it('тестовые страницы вложены в оболочку Sidenav и не занимают всю страницу', () => {
    const testPaths = testRoute?.children?.map((route) => route.path) ?? [];

    expect(testRoute).toBeDefined();
    expect(routes.some((route) => route.path === 'test')).toBe(false);
    expect(testPaths).toContain('users');
    expect(testPaths).toContain('access/roles');
    expect(testPaths).not.toContain('login');
    expect(testPaths).not.toContain('register');
    expect(testPaths).not.toContain('forbidden');
  });

  it('обычные маршруты остаются под guard-ами', () => {
    const users = shell?.children?.find((route) => route.path === 'users');

    expect(users?.canMatch).toHaveLength(1);
    expect(shell?.children?.find((route) => route.path === 'users/me')?.canActivate).toHaveLength(1);
  });
});
