import { ACCESS_API } from '@amk/domain-access-api';
import { AUTH_API } from '@amk/domain-auth-api';
import { USERS_API } from '@amk/domain-users-api';
import { DepartmentId, UserStatus, UserSummary } from '@amk/domain-users-model';
import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective, TranslocoService } from '@ngneat/transloco';
import { firstValueFrom } from 'rxjs';

import { AccessFeedbackService, ListState } from '@amk/shared-ui-feedback';
import { UserFormDialog, UserFormDialogData, UserFormValue } from './user-form-dialog';

const DEPARTMENTS: readonly DepartmentId[] = ['it', 'hr', 'finance'];

/** Список пользователей с административным CRUD по явным правам. */
@Component({
  selector: 'amk-users-list',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatIconButton,
    MatIcon,
    MatPaginator,
    MatSortModule,
    MatTableModule,
    MatTooltip,
    TranslocoDirective,
    ListState,
  ],
  templateUrl: './users-list.html',
  styleUrl: './users-list.scss',
})
export class UsersList {
  private readonly users = inject(USERS_API);

  private readonly access = inject(ACCESS_API);

  private readonly auth = inject(AUTH_API);

  private readonly feedback = inject(AccessFeedbackService);

  private readonly dialog = inject(MatDialog);

  private readonly transloco = inject(TranslocoService);

  public readonly departments = DEPARTMENTS;

  public readonly usersList = this.users.users;

  public readonly displayedColumns = ['displayName', 'email', 'departmentId', 'status', 'actions'];

  public readonly dataSource = new MatTableDataSource<UserSummary>([]);

  private readonly paginator = viewChild(MatPaginator);

  private readonly sort = viewChild(MatSort);

  public readonly loading = this.users.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly canManageStatus = computed(() => this.access.hasPermission('users:manage-status'));

  public readonly canCreate = computed(() => this.access.hasPermission('users:create'));

  public readonly canUpdate = computed(() => this.access.hasPermission('users:update'));

  public readonly canDelete = computed(() => this.access.hasPermission('users:delete'));

  public readonly form = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    departmentId: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.dataSource.filterPredicate = (user, serializedFilter) => {
      const [search = '', departmentId = ''] = serializedFilter.split('\u0000');
      const searchable = `${user.displayName} ${user.email}`.toLocaleLowerCase();
      return searchable.includes(search) && (!departmentId || user.departmentId === departmentId);
    };

    effect(() => {
      this.dataSource.data = [...this.usersList()];
    });

    effect(() => {
      const paginator = this.paginator();
      const sort = this.sort();
      if (paginator) {
        this.dataSource.paginator = paginator;
      }
      if (sort) {
        this.dataSource.sort = sort;
      }
    });

    void this.access.loadMyAccess().catch(() => this.loadError.set('common.loadFailed'));
    this.search();
  }

  public search(): void {
    const { search, departmentId } = this.form.getRawValue();
    const filter = this.form.getRawValue();
    this.dataSource.filter = `${filter.search.trim().toLocaleLowerCase()}\u0000${filter.departmentId}`;
    this.loadError.set(null);
    void this.users
      .search({ search: search || undefined, departmentId: departmentId || undefined })
      .catch(() => this.loadError.set('common.loadFailed'));
  }

  public async createUser(): Promise<void> {
    if (!this.canCreate()) {
      this.feedback.mutationDenied();
      return;
    }

    const value = await this.openForm(this.transloco.translate('users.list.createTitle'), null);
    if (!value) {
      return;
    }

    try {
      await this.users.createUser(value);
      this.feedback.success('users.list.created');
      this.search();
    } catch {
      this.feedback.error('users.list.failed');
    }
  }

  public async editUser(user: UserSummary): Promise<void> {
    if (!this.canUpdate()) {
      this.feedback.mutationDenied();
      return;
    }

    const value = await this.openForm(this.transloco.translate('users.list.editTitle'), user);
    if (!value) {
      return;
    }

    try {
      await this.users.updateUser(user.id, value);
      this.feedback.success('users.list.updated');
      this.search();
    } catch {
      this.feedback.error('users.list.failed');
    }
  }

  public async deleteUser(user: UserSummary): Promise<void> {
    if (!this.canDelete()) {
      this.feedback.mutationDenied();
      return;
    }

    if (user.id === this.auth.session()?.userId) {
      this.feedback.error('users.list.selfDelete');
      return;
    }

    const confirmed = await this.feedback.confirm({
      titleKey: 'users.list.deleteConfirm.title',
      messageKey: 'users.list.deleteConfirm.message',
      confirmKey: 'common.actions.delete',
    });
    if (!confirmed) {
      return;
    }

    try {
      await this.users.deleteUser(user.id);
      this.feedback.success('users.list.deleted');
      this.search();
    } catch {
      this.feedback.error('users.list.failed');
    }
  }

  public async toggleStatus(id: string, status: UserStatus): Promise<void> {
    if (!this.canManageStatus()) {
      this.feedback.mutationDenied();
      return;
    }

    if (id === this.auth.session()?.userId) {
      this.feedback.error('users.list.selfStatus');
      return;
    }

    const next: UserStatus = status === 'active' ? 'disabled' : 'active';
    const confirmed = await this.feedback.confirm({
      titleKey: next === 'disabled' ? 'users.list.disableConfirm.title' : 'users.list.enableConfirm.title',
      messageKey: next === 'disabled' ? 'users.list.disableConfirm.message' : 'users.list.enableConfirm.message',
      confirmKey: next === 'disabled' ? 'common.actions.confirm' : 'common.actions.confirm',
      destructive: next === 'disabled',
    });
    if (!confirmed) {
      return;
    }

    try {
      await this.users.setStatus(id, next);
      this.feedback.success('users.list.statusUpdated');
      this.search();
    } catch {
      this.feedback.error('users.list.failed');
    }
  }

  private openForm(title: string, user: UserSummary | null): Promise<UserFormValue | undefined> {
    const data: UserFormDialogData = { title: title, user: user, departments: DEPARTMENTS };
    const dialogRef = this.dialog.open(UserFormDialog, {
      data,
      ariaLabel: title,
      autoFocus: 'dialog',
      restoreFocus: true,
      width: 'min(28rem, 90vw)',
    });
    return firstValueFrom(dialogRef.afterClosed());
  }
}
