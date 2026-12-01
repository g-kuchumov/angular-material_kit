import { InjectionToken, Signal } from '@angular/core';

import {
  CreateUserRequest,
  UpdateProfileRequest,
  UpdateUserRequest,
  UserDetail,
  UserId,
  UserSearchQuery,
  UserStatus,
  UserSummary,
} from '@amk/domain-users-model';

/**
 * Контракт пользовательского домена.
 *
 * Домен отвечает за карточки пользователей: профиль, каталог, статус и CRUD.
 * Роли, права и аудит живут в отдельном `ACCESS_API`, аутентификация — в `AUTH_API`.
 */
export interface UsersApi {
  readonly currentUser: Signal<UserSummary | null>;
  readonly users: Signal<readonly UserSummary[]>;
  readonly loading: Signal<boolean>;

  loadCurrentUser(): Promise<void>;
  search(query?: UserSearchQuery): Promise<void>;
  getById(id: UserId): Promise<UserDetail>;
  updateProfile(patch: UpdateProfileRequest): Promise<void>;
  setStatus(id: UserId, status: UserStatus): Promise<void>;
  createUser(input: CreateUserRequest): Promise<UserDetail>;
  updateUser(id: UserId, patch: UpdateUserRequest): Promise<UserDetail>;
  deleteUser(id: UserId): Promise<void>;
}

/** Токен, через который фичи получают пользовательские данные, не зная реализацию. */
export const USERS_API = new InjectionToken<UsersApi>('USERS_API');
