import { TestBed } from '@angular/core/testing';

import { USERS_API } from '@amk/domain-users-api';
import { provideUsers } from './provide-users';

describe('UsersService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideUsers() });
  });

  it('загружает текущего пользователя и фильтрует каталог по отделу', async () => {
    const api = TestBed.inject(USERS_API);

    await api.loadCurrentUser();
    await api.search({ departmentId: 'hr' });

    expect(api.currentUser()?.departmentId).toBe('it');
    expect(api.users().map((user) => user.departmentId)).toEqual(['hr']);
  });

  it('меняет статус пользователя и не трогает остальных', async () => {
    const api = TestBed.inject(USERS_API);

    await api.setStatus('u-3', 'active');

    expect((await api.getById('u-3')).status).toBe('active');
    expect((await api.getById('u-1')).status).toBe('active');
  });

  it('создаёт пользователя и запрещает дубли email', async () => {
    const api = TestBed.inject(USERS_API);

    const created = await api.createUser({
      login: 'new',
      email: 'NEW@AMK.LOCAL',
      lastName: 'Новый',
      firstName: 'Пользователь',
      gender: 'male',
      departmentId: 'it',
    });

    expect(created.email).toBe('new@amk.local');
    expect((await api.getById(created.id)).displayName).toBe('Новый Пользователь');
    await expect(
      api.createUser({
        login: 'new2',
        email: 'new@amk.local',
        lastName: 'Дубль',
        firstName: 'Пользователь',
        gender: 'male',
        departmentId: 'it',
      }),
    ).rejects.toThrow();
  });

  it('изменяет и удаляет пользователя', async () => {
    const api = TestBed.inject(USERS_API);

    await api.updateUser('u-3', { lastName: 'Сидоров', firstName: 'Виктор', status: 'active' });
    expect((await api.getById('u-3')).displayName).toBe('Сидоров Виктор Алексеевич');

    await api.deleteUser('u-3');
    await expect(api.getById('u-3')).rejects.toThrow();
  });
});
