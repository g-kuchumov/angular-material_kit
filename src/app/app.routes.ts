import { Routes } from '@angular/router';

import { Sidenav } from '@amk/shared-ui-sidenav';
import { authGuard, permissionGuard } from './guards';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('@amk/features-auth').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('@amk/features-auth').then((m) => m.Register),
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    path: '',
    component: Sidenav,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'users/me',
      },
      {
        path: 'users/me',
        canActivate: [authGuard],
        loadComponent: () => import('@amk/features-users-profile').then((m) => m.UserProfile),
      },
      {
        path: 'users',
        canMatch: [permissionGuard('users:read:all')],
        loadComponent: () => import('@amk/features-users-list').then((m) => m.UsersList),
      },
      {
        path: 'access/branches',
        canMatch: [permissionGuard('branches:read')],
        loadComponent: () => import('@amk/features-access-branches').then((m) => m.AccessBranches),
      },
      {
        path: 'access/roles',
        canMatch: [permissionGuard('roles:read')],
        loadComponent: () => import('@amk/features-access-roles').then((m) => m.AccessRoles),
      },
      {
        path: 'access/grants',
        canMatch: [permissionGuard('grants:read')],
        loadComponent: () => import('@amk/features-access-grants').then((m) => m.AccessGrants),
      },
      {
        path: 'access/approvals',
        canMatch: [permissionGuard('access:approve')],
        loadComponent: () => import('@amk/features-access-approvals').then((m) => m.AccessApprovals),
      },
      {
        path: 'access/audit',
        canMatch: [permissionGuard('audit:read')],
        loadComponent: () => import('@amk/features-access-audit').then((m) => m.AccessAudit),
      },
      {
        /**
         * Тестовые копии всех контентных страниц без гардов, кроме входа и ошибок.
         * Меню «Test routes» ведёт сюда независимо от прав. Вложенность в ''
         * означает, что страницы открываются внутри контентного router-outlet
         * оболочки Sidenav, а не вместо неё.
         */
        path: 'test',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'users' },
          {
            path: 'users/me',
            loadComponent: () => import('@amk/features-users-profile').then((m) => m.UserProfile),
          },
          {
            path: 'users',
            loadComponent: () => import('@amk/features-users-list').then((m) => m.UsersList),
          },
          {
            path: 'access/branches',
            loadComponent: () => import('@amk/features-access-branches').then((m) => m.AccessBranches),
          },
          {
            path: 'access/roles',
            loadComponent: () => import('@amk/features-access-roles').then((m) => m.AccessRoles),
          },
          {
            path: 'access/grants',
            loadComponent: () => import('@amk/features-access-grants').then((m) => m.AccessGrants),
          },
          {
            path: 'access/approvals',
            loadComponent: () => import('@amk/features-access-approvals').then((m) => m.AccessApprovals),
          },
          {
            path: 'access/audit',
            loadComponent: () => import('@amk/features-access-audit').then((m) => m.AccessAudit),
          },
        ],
      },
    ],
  },
];
