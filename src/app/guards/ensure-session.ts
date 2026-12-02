import { inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';

import { ACCESS_API } from '@amk/domain-access-api';
import { AUTH_API } from '@amk/domain-auth-api';
import { isSessionExpired } from '@amk/domain-auth-model';

/**
 * Гарды вызывают её до проверки прав: истёкшая сессия сначала обновляется один
 * раз. Если refresh недоступен, пользователь возвращается на вход с returnUrl.
 */
export async function ensureFreshSession(returnUrl: string): Promise<boolean | UrlTree> {
  const auth = inject(AUTH_API);
  const access = inject(ACCESS_API);
  const router = inject(Router);
  const session = auth.session();

  if (!session) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
  }

  if (!isSessionExpired(session)) {
    return true;
  }

  try {
    await auth.refresh();
    await access.loadMyAccess();
    return true;
  } catch {
    await auth.logout();
    return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
  }
}
