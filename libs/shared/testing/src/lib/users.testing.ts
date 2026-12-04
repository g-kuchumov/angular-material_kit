import { computed, Provider, signal } from '@angular/core';

import { USERS_API, UsersApi } from '@amk/domain-users-api';
import {
  CreateUserRequest,
  formatUserDisplayName,
  UpdateProfileRequest,
  UpdateUserRequest,
  UserDetail,
  UserId,
  UserSearchQuery,
  UserStatus,
  UserSummary,
} from '@amk/domain-users-model';

const TEST_USERS: readonly UserDetail[] = [
  {
    id: 'test-user',
    login: 'test',
    email: 'test@amk.local',
    lastName: 'Тестовый',
    firstName: 'Пользователь',
    displayName: 'Тестовый Пользователь',
    gender: 'male',
    phone: '+7 900 000-00-00',
    departmentId: 'it',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'admin',
      status: 'active',
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'test-it',
    login: 'it',
    email: 'it@amk.local',
    lastName: 'Сотрудник',
    firstName: 'ИТ',
    displayName: 'Сотрудник ИТ',
    gender: 'male',
    departmentId: 'it',
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'test-hr',
    login: 'hr',
    email: 'hr@amk.local',
    lastName: 'Сотрудник',
    firstName: 'HR',
    displayName: 'Сотрудник HR',
    gender: 'female',
    departmentId: 'hr',
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

function optional(value: string | undefined): string | undefined {
  return value?.trim() ? value.trim() : undefined;
}

function toSummary(user: UserDetail): UserSummary {
  const {
    id,
    login,
    email,
    lastName,
    firstName,
    middleName,
    displayName,
    gender,
    phone,
    departmentId,
    status,
    avatarUrl,
    roles,
    studentProfile,
    staffProfile,
  } = user;
  return {
    id,
    login,
    email,
    lastName,
    firstName,
    middleName,
    displayName,
    gender,
    phone,
    departmentId,
    status,
    avatarUrl,
    roles,
    studentProfile,
    staffProfile,
  };
}

/** Тестовый дублёр пользовательского домена: данные без HttpClient. */
class TestUsersApi implements UsersApi {
  private readonly detailState = signal<readonly UserDetail[]>(TEST_USERS);

  private nextUserId = TEST_USERS.length + 1;

  private readonly currentUserState = signal<UserSummary | null>(null);

  private readonly queryState = signal<UserSearchQuery>({});

  private readonly loadingState = signal(false);

  public readonly currentUser = this.currentUserState.asReadonly();

  public readonly users = computed<readonly UserSummary[]>(() => {
    const query = this.queryState();
    const search = query.search?.trim().toLowerCase();

    return this.detailState()
      .filter((user) => {
        const matchesSearch =
          !search || `${user.displayName} ${user.email} ${user.login}`.toLowerCase().includes(search);
        const matchesDepartment = !query.departmentId || user.departmentId === query.departmentId;
        return matchesSearch && matchesDepartment;
      })
      .map(toSummary);
  });

  public readonly loading = this.loadingState.asReadonly();

  public loadCurrentUser(): Promise<void> {
    const first = this.detailState().at(0);
    this.currentUserState.set(first ? toSummary(first) : null);
    return Promise.resolve();
  }

  public search(query: UserSearchQuery = {}): Promise<void> {
    this.queryState.set(query);
    return Promise.resolve();
  }

  public getById(id: UserId): Promise<UserDetail> {
    const user = this.detailState().find((item) => item.id === id);
    return user ? Promise.resolve(user) : Promise.reject(new Error(`Пользователь ${id} не найден`));
  }

  public updateProfile(patch: UpdateProfileRequest): Promise<void> {
    const current = this.currentUserState();
    if (!current) {
      return Promise.reject(new Error('Текущий пользователь не загружен'));
    }

    this.detailState.update((users) =>
      users.map((user) => {
        if (user.id !== current.id) return user;
        const next = {
          ...user,
          ...(patch.email !== undefined ? { email: patch.email.trim().toLowerCase() } : {}),
          ...(patch.phone !== undefined ? { phone: optional(patch.phone) } : {}),
          ...(patch.avatarUrl !== undefined ? { avatarUrl: optional(patch.avatarUrl) } : {}),
        };
        return next;
      }),
    );
    const refreshed = this.detailState().find((user) => user.id === current.id);
    this.currentUserState.set(refreshed ? toSummary(refreshed) : null);
    return Promise.resolve();
  }

  public setStatus(id: UserId, status: UserStatus): Promise<void> {
    this.detailState.update((users) => users.map((user) => (user.id === id ? { ...user, status } : user)));
    return Promise.resolve();
  }

  public createUser(input: CreateUserRequest): Promise<UserDetail> {
    const now = new Date().toISOString();
    const id = `test-user-${String(this.nextUserId)}`;
    this.nextUserId += 1;
    const user: UserDetail = {
      id,
      login: input.login,
      email: input.email,
      lastName: input.lastName,
      firstName: input.firstName,
      middleName: input.middleName,
      displayName: formatUserDisplayName(input),
      gender: input.gender,
      phone: input.phone,
      departmentId: input.departmentId,
      status: input.status ?? 'pending',
      createdAt: now,
      updatedAt: now,
    };
    this.detailState.update((users) => [...users, user]);
    return Promise.resolve(user);
  }

  public updateUser(id: UserId, patch: UpdateUserRequest): Promise<UserDetail> {
    const existing = this.detailState().find((user) => user.id === id);
    if (!existing) {
      return Promise.reject(new Error(`Пользователь ${id} не найден`));
    }

    const next = {
      ...existing,
      ...(patch.login ? { login: patch.login } : {}),
      ...(patch.email ? { email: patch.email } : {}),
      ...(patch.lastName ? { lastName: patch.lastName } : {}),
      ...(patch.firstName ? { firstName: patch.firstName } : {}),
      middleName: patch.middleName !== undefined ? optional(patch.middleName) : existing.middleName,
      ...(patch.gender ? { gender: patch.gender } : {}),
      phone: patch.phone !== undefined ? optional(patch.phone) : existing.phone,
      ...(patch.departmentId ? { departmentId: patch.departmentId } : {}),
      ...(patch.status ? { status: patch.status } : {}),
    };
    const updated: UserDetail = {
      ...next,
      displayName: formatUserDisplayName(next),
      updatedAt: new Date().toISOString(),
    };
    this.detailState.update((users) => users.map((user) => (user.id === id ? updated : user)));
    return Promise.resolve(updated);
  }

  public deleteUser(id: UserId): Promise<void> {
    this.detailState.update((users) => users.filter((user) => user.id !== id));
    return Promise.resolve();
  }
}

/** Подменяет USERS_API в тестах. */
export function provideTestUsers(): Provider[] {
  return [{ provide: USERS_API, useFactory: () => new TestUsersApi() }];
}
