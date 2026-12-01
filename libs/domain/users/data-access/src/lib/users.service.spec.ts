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

    const created = await api.createUser({ email: 'NEW@AMK.LOCAL', displayName: 'Новый', departmentId: 'it' });

    expect(created.email).toBe('new@amk.local');
    expect((await api.getById(created.id)).displayName).toBe('Новый');
    await expect(
      api.createUser({ email: 'new@amk.local', displayName: 'Дубль', departmentId: 'it' }),
    ).rejects.toThrow();
  });

  it('изменяет и удаляет пользователя', async () => {
    const api = TestBed.inject(USERS_API);

    await api.updateUser('u-3', { displayName: 'Виктор Обновлённый', status: 'active' });
    expect((await api.getById('u-3')).displayName).toBe('Виктор Обновлённый');

    await api.deleteUser('u-3');
    await expect(api.getById('u-3')).rejects.toThrow();
  });
});
