import { TestBed } from '@angular/core/testing';

import { ACCESS_API } from '@amk/domain-access-api';
import { provideAccess } from '@amk/domain-access-data-access';
import { AUTH_API } from '@amk/domain-auth-api';
import { provideAuth } from '@amk/domain-auth-data-access';
import { SIDENAV_API, SidenavNode } from '@amk/domain-navigation-api';
import { provideSidenav } from '@amk/domain-navigation-data-access';
import { provideTestTransloco } from '@amk/shared-testing';
import { APP_SIDENAV_NODES, provideAccessSidenavVisibility } from './app.navigation';

function configure(permissions: readonly string[]): void {
  TestBed.configureTestingModule({
    providers: [
      ...provideTestTransloco(),
      ...provideSidenav(APP_SIDENAV_NODES),
      provideAccessSidenavVisibility(),
      {
        provide: ACCESS_API,
        useValue: { hasPermission: (permission: string) => permissions.includes(permission) },
      },
    ],
  });
}

function menu(): readonly SidenavNode[] {
  return TestBed.inject(SIDENAV_API).menu();
}

function routesOf(node: SidenavNode): string[] {
  return [...(node.route ? [node.route] : []), ...node.children.flatMap(routesOf)];
}

describe('app.navigation', () => {
  it('тестовый раздел доступен без прав и содержит все маршруты', () => {
    configure([]);

    const tests = menu().find((node) => node.id === 'test-routes');

    if (!tests) {
      throw new Error('Test routes node not found');
    }

    expect(routesOf(tests).sort()).toEqual(
      [
        'test/users/me',
        'test/users',
        'test/access/branches',
        'test/access/roles',
        'test/access/grants',
        'test/access/approvals',
        'test/access/audit',
      ].sort(),
    );
  });

  it('обычный раздел скрывается, когда нет доступных подразделов', () => {
    configure([]);

    expect(menu().map((node) => node.id)).not.toContain('access');
  });

  it('Access показывает только доступные маршруты без лишней вложенности', () => {
    configure(['users:read:all']);

    const access = menu().find((node) => node.id === 'access');

    expect(access?.children.map((node) => node.id)).toEqual(['user-catalog']);
    expect(menu().map((node) => node.id)).toContain('test-routes');
  });

  it('основное меню содержит только существующие маршруты', () => {
    configure([
      'users:read:self',
      'users:read:all',
      'branches:read',
      'roles:read',
      'grants:read',
      'access:approve',
      'audit:read',
    ]);

    const mainRoutes = menu()
      .filter((node) => node.id !== 'test-routes')
      .flatMap(routesOf);

    expect(mainRoutes).toContain('users');
    expect(mainRoutes).toContain('access/roles');
    expect(mainRoutes).not.toContain('login');
    expect(mainRoutes).not.toContain('forbidden');
  });

  it('Approvals, Audit и Branch scopes показываются по правам', () => {
    configure(['access:approve', 'audit:read', 'branches:read']);

    const access = menu().find((node) => node.id === 'access');

    expect(access?.children.map((node) => node.id)).toEqual(['approvals', 'audit', 'branch-access']);
  });

  it('после входа показывает доступные маршруты прав в основном меню', async () => {
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        ...provideSidenav(APP_SIDENAV_NODES),
        provideAccessSidenavVisibility(),
        ...provideAuth(),
        ...provideAccess(),
      ],
    });

    await TestBed.inject(AUTH_API).login({ email: 'boris@amk.local', password: 'secret' });
    await TestBed.inject(ACCESS_API).loadMyAccess();

    const access = menu().find((node) => node.id === 'access');

    expect(access?.children.map((node) => node.id)).toEqual(expect.arrayContaining(['user-catalog', 'branch-access']));
  });
});
