import { CanActivateFn } from '@angular/router';

import { ensureFreshSession } from './ensure-session';

/**
 * Маршрутизатор не является источником истины: он только прячет навигацию.
 * Авторитетную проверку сессии выполняет backend; гард обновляет истёкшую
 * сессию через AUTH_API.refresh() и уводит на вход, если обновление не удалось.
 */
export const authGuard: CanActivateFn = async (_route, state) => ensureFreshSession(state.url);
