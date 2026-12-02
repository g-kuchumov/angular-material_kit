import { inject, Provider } from '@angular/core';

import { ACCESS_API } from '@amk/domain-access-api';
import { Permission } from '@amk/domain-access-model';
import {
  createSidenavNode,
  SIDENAV_VISIBILITY_CHECKER,
  SidenavNode,
  SidenavVisibilityChecker,
} from '@amk/domain-navigation-api';

const ALWAYS = { alwaysVisible: true } as const;

const LABEL_KEYS = new Map<string, string>([
  ['Test routes', 'sidenav.items.testRoutes'],
  ['My profile', 'sidenav.items.myProfile'],
  ['Access', 'sidenav.items.access'],
  ['Users', 'sidenav.items.userCatalog'],
  ['Roles', 'sidenav.items.roles'],
  ['Grants', 'sidenav.items.grants'],
  ['Approvals', 'sidenav.items.approvals'],
  ['Audit', 'sidenav.items.audit'],
  ['Branch scopes', 'sidenav.items.branchScopes'],
]);

/** Название узла берётся из i18n; обычный label остаётся запасным. */
function menuNode(partial: Parameters<typeof createSidenavNode>[0]): SidenavNode {
  const labelKey = LABEL_KEYS.get(partial.label);
  return createSidenavNode(labelKey ? { ...partial, labelKey } : partial);
}

/**
 * Конкретное меню приложения — часть композиции, а не реализации навигации.
 */
export const APP_SIDENAV_NODES: readonly SidenavNode[] = [
  createSidenavNode({
    id: 'test-routes',
    label: 'Test routes',
    icon: 'bug_report',
    visibility: ALWAYS,
    children: [
      createSidenavNode({
        id: 'test-profile',
        label: 'My profile',
        icon: 'person',
        route: 'test/users/me',
        visibility: ALWAYS,
      }),
      createSidenavNode({
        id: 'test-access',
        label: 'Access',
        icon: 'shield',
        visibility: ALWAYS,
        children: [
          createSidenavNode({
            id: 'test-user-catalog',
            label: 'Users',
            icon: 'group',
            route: 'test/users',
            visibility: ALWAYS,
          }),
          createSidenavNode({
            id: 'test-roles',
            label: 'Roles',
            icon: 'badge',
            route: 'test/access/roles',
            visibility: ALWAYS,
          }),
          createSidenavNode({
            id: 'test-grants',
            label: 'Grants',
            icon: 'key',
            route: 'test/access/grants',
            visibility: ALWAYS,
          }),
          createSidenavNode({
            id: 'test-approvals',
            label: 'Approvals',
            icon: 'fact_check',
            route: 'test/access/approvals',
            visibility: ALWAYS,
          }),
          createSidenavNode({
            id: 'test-audit',
            label: 'Audit',
            icon: 'history',
            route: 'test/access/audit',
            visibility: ALWAYS,
          }),
          createSidenavNode({
            id: 'test-branch-access',
            label: 'Branch scopes',
            icon: 'account_tree',
            route: 'test/access/branches',
            visibility: ALWAYS,
          }),
        ],
      }),
    ],
  }),
  menuNode({
    id: 'access',
    label: 'Access',
    icon: 'shield',
    children: [
      menuNode({
        id: 'user-catalog',
        label: 'Users',
        icon: 'group',
        route: 'users',
        visibility: { permission: 'users:read:all' },
      }),
      menuNode({
        id: 'roles',
        label: 'Roles',
        icon: 'badge',
        route: 'access/roles',
        visibility: { permission: 'roles:read' },
      }),
      menuNode({
        id: 'grants',
        label: 'Grants',
        icon: 'key',
        route: 'access/grants',
        visibility: { permission: 'grants:read' },
      }),
      menuNode({
        id: 'approvals',
        label: 'Approvals',
        icon: 'fact_check',
        route: 'access/approvals',
        visibility: { permission: 'access:approve' },
      }),
      menuNode({
        id: 'audit',
        label: 'Audit',
        icon: 'history',
        route: 'access/audit',
        visibility: { permission: 'audit:read' },
      }),
      menuNode({
        id: 'branch-access',
        label: 'Branch scopes',
        icon: 'account_tree',
        route: 'access/branches',
        visibility: { permission: 'branches:read' },
      }),
    ],
  }),
];

/**
 * Адаптер навигации к домену доступа. Проверка нужна только для UX;
 * авторитетное решение по-прежнему принимает backend.
 */
export function provideAccessSidenavVisibility(): Provider {
  return {
    provide: SIDENAV_VISIBILITY_CHECKER,
    useFactory: (): SidenavVisibilityChecker => {
      const access = inject(ACCESS_API);

      return {
        canSee: (node: SidenavNode) => {
          const permission = node.visibility?.permission as Permission | undefined;
          return !permission || access.hasPermission(permission);
        },
      };
    },
  };
}
