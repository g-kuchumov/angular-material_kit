import { computed, Injectable, signal } from '@angular/core';

import { UsersApi } from '@amk/domain-users-api';
import {
  CreateUserRequest,
  formatUserDisplayName,
  Paged,
  UpdateProfileRequest,
  UpdateUserRequest,
  UserDetail,
  UserId,
  UserSearchQuery,
  UserStatus,
  UserSummary,
} from '@amk/domain-users-model';

/**
 * Демонстрационный источник пользователей.
 *
 * Единственное место домена, где решается, откуда берутся данные: сейчас —
 * локальный массив, позже — HttpClient. Контракт `UsersApi` от этого не меняется.
 */
const SEED_USERS: readonly UserDetail[] = [
  {
    id: 'u-1',
    login: 'anna',
    email: 'anna@amk.local',
    lastName: 'Иванова',
    firstName: 'Анна',
    middleName: 'Сергеевна',
    displayName: 'Иванова Анна Сергеевна',
    gender: 'female',
    phone: '+7 900 100-00-01',
    departmentId: 'it',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'admin',
      status: 'active',
    },
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'u-2',
    login: 'boris',
    email: 'boris@amk.local',
    lastName: 'Петров',
    firstName: 'Борис',
    middleName: 'Игоревич',
    displayName: 'Петров Борис Игоревич',
    gender: 'male',
    phone: '+7 900 100-00-02',
    departmentId: 'hr',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'admin',
      status: 'active',
    },
    createdAt: '2026-01-11T09:00:00.000Z',
    updatedAt: '2026-01-11T09:00:00.000Z',
  },
  {
    id: 'u-3',
    login: 'victor',
    email: 'victor@amk.local',
    lastName: 'Сидоров',
    firstName: 'Виктор',
    middleName: 'Алексеевич',
    displayName: 'Сидоров Виктор Алексеевич',
    gender: 'male',
    phone: '+7 900 100-00-03',
    departmentId: 'finance',
    status: 'pending',
    roles: ['STUDENT'],
    studentProfile: {
      branchName: 'Филиал №1',
      status: 'active',
      needsDormitory: true,
      benefitCategoryName: 'Общая категория',
      enrollments: [
        {
          kind: 'main',
          speciality: 'Информационные системы',
          group: 'ИС-21',
          course: 3,
          branchName: 'Филиал №1',
          status: 'active',
        },
      ],
    },
    createdAt: '2026-01-12T09:00:00.000Z',
    updatedAt: '2026-01-12T09:00:00.000Z',
  },
  {
    id: 'u-4',
    login: 'access',
    email: 'access@amk.local',
    lastName: 'Кузнецова',
    firstName: 'Марина',
    middleName: 'Олеговна',
    displayName: 'Кузнецова Марина Олеговна',
    gender: 'female',
    phone: '+7 900 100-00-04',
    departmentId: 'it',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'admin',
      status: 'active',
    },
    createdAt: '2026-01-13T09:00:00.000Z',
    updatedAt: '2026-01-13T09:00:00.000Z',
  },
  {
    id: 'u-5',
    login: 'approver',
    email: 'approver@amk.local',
    lastName: 'Романов',
    firstName: 'Дмитрий',
    middleName: 'Павлович',
    displayName: 'Романов Дмитрий Павлович',
    gender: 'male',
    phone: '+7 900 100-00-05',
    departmentId: 'it',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'commandant',
      status: 'active',
    },
    createdAt: '2026-01-14T09:00:00.000Z',
    updatedAt: '2026-01-14T09:00:00.000Z',
  },
  {
    id: 'u-6',
    login: 'auditor',
    email: 'auditor@amk.local',
    lastName: 'Смирнова',
    firstName: 'Елена',
    middleName: 'Викторовна',
    displayName: 'Смирнова Елена Викторовна',
    gender: 'female',
    phone: '+7 900 100-00-06',
    departmentId: 'it',
    status: 'active',
    roles: ['STAFF'],
    staffProfile: {
      branchName: 'Главный корпус',
      position: 'accountant',
      status: 'active',
    },
    createdAt: '2026-01-15T09:00:00.000Z',
    updatedAt: '2026-01-15T09:00:00.000Z',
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

@Injectable()
export class UsersService implements UsersApi {
  private readonly detailState = signal<readonly UserDetail[]>(SEED_USERS);

  private nextUserId = SEED_USERS.length + 1;

  private readonly currentUserState = signal<UserSummary | null>(null);

  private readonly queryState = signal<UserSearchQuery>({});

  private readonly loadingState = signal(false);

  public readonly currentUser = this.currentUserState.asReadonly();

  public readonly users = computed<readonly UserSummary[]>(() => {
    const query = this.queryState();
    const search = query.search?.trim().toLowerCase();

    return this.detailState()
      .filter((user) => {
        const haystack = `${user.displayName} ${user.email} ${user.login} ${user.phone ?? ''}`.toLowerCase();
        const matchesSearch = !search || haystack.includes(search);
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
    this.loadingState.set(true);
    this.queryState.set(query);
    this.loadingState.set(false);
    return Promise.resolve();
  }

  public getById(id: UserId): Promise<UserDetail> {
    const user = this.detailState().find((item) => item.id === id);
    if (!user) {
      return Promise.reject(new Error(`Пользователь ${id} не найден`));
    }
    return Promise.resolve(user);
  }

  public updateProfile(patch: UpdateProfileRequest): Promise<void> {
    const current = this.currentUserState();
    if (!current) {
      return Promise.reject(new Error('Текущий пользователь не загружен'));
    }

    const updatedAt = new Date().toISOString();
    this.detailState.update((users) =>
      users.map((user) => {
        if (user.id !== current.id) {
          return user;
        }
        const next = {
          ...user,
          ...(patch.email !== undefined ? { email: patch.email.trim().toLowerCase() } : {}),
          ...(patch.phone !== undefined ? { phone: optional(patch.phone) } : {}),
          ...(patch.avatarUrl !== undefined ? { avatarUrl: optional(patch.avatarUrl) } : {}),
          updatedAt,
        };
        return next;
      }),
    );

    const refreshed = this.detailState().find((user) => user.id === current.id);
    this.currentUserState.set(refreshed ? toSummary(refreshed) : null);
    return Promise.resolve();
  }

  public setStatus(id: UserId, status: UserStatus): Promise<void> {
    const updatedAt = new Date().toISOString();
    this.detailState.update((users) => users.map((user) => (user.id === id ? { ...user, status, updatedAt } : user)));

    const current = this.currentUserState();
    if (current?.id === id) {
      const refreshed = this.detailState().find((user) => user.id === id);
      this.currentUserState.set(refreshed ? toSummary(refreshed) : null);
    }
    return Promise.resolve();
  }

  public createUser(input: CreateUserRequest): Promise<UserDetail> {
    const email = input.email.trim().toLowerCase();
    const login = input.login.trim();
    const lastName = input.lastName.trim();
    const firstName = input.firstName.trim();
    if (!email || !login || !lastName || !firstName || !input.departmentId) {
      return Promise.reject(new Error('Заполните логин, ФИО, email и подразделение'));
    }
    if (
      this.detailState().some(
        (user) => user.email.toLowerCase() === email || user.login.toLowerCase() === login.toLowerCase(),
      )
    ) {
      return Promise.reject(new Error(`Пользователь ${email} уже существует`));
    }

    const now = new Date().toISOString();
    const id = `u-${String(this.nextUserId)}`;
    this.nextUserId += 1;
    const middleName = optional(input.middleName);
    const phone = optional(input.phone);
    const user: UserDetail = {
      id,
      login,
      email,
      lastName,
      firstName,
      middleName,
      displayName: formatUserDisplayName({ lastName, firstName, middleName }),
      gender: input.gender,
      phone,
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

    const email = patch.email?.trim().toLowerCase();
    const login = patch.login?.trim();
    if (
      (email && this.detailState().some((user) => user.id !== id && user.email.toLowerCase() === email)) ||
      (login && this.detailState().some((user) => user.id !== id && user.login.toLowerCase() === login.toLowerCase()))
    ) {
      return Promise.reject(new Error(`Пользователь ${email ?? login ?? id} уже существует`));
    }

    const next = {
      ...existing,
      ...(email ? { email } : {}),
      ...(login ? { login } : {}),
      ...(patch.lastName ? { lastName: patch.lastName.trim() } : {}),
      ...(patch.firstName ? { firstName: patch.firstName.trim() } : {}),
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

    const current = this.currentUserState();
    if (current?.id === id) {
      this.currentUserState.set(toSummary(updated));
    }
    return Promise.resolve(updated);
  }

  public deleteUser(id: UserId): Promise<void> {
    if (!this.detailState().some((user) => user.id === id)) {
      return Promise.reject(new Error(`Пользователь ${id} не найден`));
    }

    this.detailState.update((users) => users.filter((user) => user.id !== id));
    if (this.currentUserState()?.id === id) {
      this.currentUserState.set(null);
    }
    return Promise.resolve();
  }
}

/** Служебный тип для будущего HTTP-клиента: ответ search с пагинацией. */
export type UsersPage = Paged<UserSummary>;
