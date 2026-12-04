import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';

import { ACCESS_API } from '@amk/domain-access-api';
import { USERS_API } from '@amk/domain-users-api';
import { provideTestApp } from '@amk/shared-testing';
import { AccessFeedbackService } from '@amk/shared-ui-feedback';
import { UserFormDialog, UserFormValue } from './user-form-dialog';
import { UsersList } from './users-list';

const FORM_VALUE: UserFormValue = {
  login: 'new',
  email: 'new@amk.local',
  lastName: 'Новый',
  firstName: 'Пользователь',
  gender: 'male',
  departmentId: 'it',
};

function mockForm(): void {
  vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
    afterClosed: () => of(FORM_VALUE),
  } as unknown as MatDialogRef<UserFormDialog, UserFormValue | undefined>);
}

describe('UsersList', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsersList],
      providers: [provideTestApp()],
    }).compileComponents();

    vi.spyOn(TestBed.inject(ACCESS_API), 'hasPermission').mockReturnValue(true);
    vi.spyOn(TestBed.inject(AccessFeedbackService), 'confirm').mockResolvedValue(true);
  });

  it('фильтрует каталог по отделу', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();

    fixture.componentInstance.form.setValue({ search: '', departmentId: 'hr' });
    fixture.componentInstance.search();
    await fixture.whenStable();

    expect(fixture.componentInstance.usersList().map((user) => user.departmentId)).toEqual(['hr']);
  });

  it('подключает пагинацию и сортировку Material к таблице', async () => {
    const fixture = TestBed.createComponent(UsersList);
    fixture.detectChanges();
    await fixture.whenStable();
    TestBed.tick();

    expect(fixture.debugElement.query(By.directive(MatPaginator))).toBeTruthy();
    expect(fixture.componentInstance.dataSource.paginator).toBeDefined();
    expect(fixture.componentInstance.dataSource.sort).toBeDefined();
  });

  it('создаёт пользователя через форму', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();
    mockForm();
    const create = vi.spyOn(TestBed.inject(USERS_API), 'createUser');
    const success = vi.spyOn(TestBed.inject(AccessFeedbackService), 'success');

    await fixture.componentInstance.createUser();

    expect(create).toHaveBeenCalledWith(FORM_VALUE);
    expect(success).toHaveBeenCalledWith('users.list.created');
  });

  it('изменяет выбранного пользователя', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();
    mockForm();
    const update = vi.spyOn(TestBed.inject(USERS_API), 'updateUser');
    const user = fixture.componentInstance.usersList()[0];

    await fixture.componentInstance.editUser(user);

    expect(update).toHaveBeenCalledWith(user.id, FORM_VALUE);
  });

  it('удаляет пользователя только после подтверждения', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();
    const users = TestBed.inject(USERS_API);
    const remove = vi.spyOn(users, 'deleteUser');
    const user = fixture.componentInstance.usersList()[0];

    await fixture.componentInstance.deleteUser(user);

    expect(remove).toHaveBeenCalledWith(user.id);
  });

  it('не удаляет пользователя при отмене подтверждения', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();
    vi.spyOn(TestBed.inject(AccessFeedbackService), 'confirm').mockResolvedValue(false);
    const remove = vi.spyOn(TestBed.inject(USERS_API), 'deleteUser');
    const user = fixture.componentInstance.usersList()[0];

    await fixture.componentInstance.deleteUser(user);

    expect(remove).not.toHaveBeenCalled();
  });

  it('меняет статус пользователя через контракт', async () => {
    const fixture = TestBed.createComponent(UsersList);
    await fixture.whenStable();

    const setStatus = vi.spyOn(TestBed.inject(USERS_API), 'setStatus');
    await fixture.componentInstance.toggleStatus('test-hr', 'active');

    expect(setStatus).toHaveBeenCalledWith('test-hr', 'disabled');
  });
});
