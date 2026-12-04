import { ACCESS_API } from '@amk/domain-access-api';
import { AccessScope, departmentScope, RoleAssignment } from '@amk/domain-access-model';
import { AUTH_API } from '@amk/domain-auth-api';
import { USERS_API } from '@amk/domain-users-api';
import { DepartmentId } from '@amk/domain-users-model';
import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective } from '@ngneat/transloco';

import { AccessFeedbackService, HintIcon, ListState } from '@amk/shared-ui-feedback';

const DEPARTMENTS: readonly DepartmentId[] = ['it', 'hr', 'finance'];

/**
 * Назначение ролей с разделением обязанностей. Администратор доступа видит
 * только свой отдел, не может назначить или отозвать роль у самого себя,
 * а каждое действие уходит на подписание отдельному подписанту.
 */
@Component({
  selector: 'amk-access-grants',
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
    HintIcon,
    ListState,
    FormsModule,
  ],
  templateUrl: './access-grants.html',
  styleUrl: './access-grants.scss',
})
export class AccessGrants {
  private readonly access = inject(ACCESS_API);

  private readonly users = inject(USERS_API);

  private readonly auth = inject(AUTH_API);

  private readonly feedback = inject(AccessFeedbackService);

  public readonly departments = DEPARTMENTS;

  public readonly usersList = this.users.users;

  public readonly roles = this.access.roles;

  public readonly grants = this.access.grants;

  public readonly filter = new FormControl('', { nonNullable: true });

  public readonly displayedColumns = ['userId', 'roleId', 'scope', 'grantedBy', 'actions'];

  public readonly dataSource = new MatTableDataSource<RoleAssignment>([]);

  private readonly paginator = viewChild(MatPaginator);

  private readonly sort = viewChild(MatSort);

  public readonly loading = this.access.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly pending = signal<string | null>(null);

  public readonly error = signal<string | null>(null);

  public readonly departmentScope = computed<AccessScope>(() => {
    const departmentId = this.auth.session()?.departmentId;
    return departmentId ? departmentScope(departmentId) : 'global';
  });

  public readonly canAssignGlobal = computed(() => this.access.hasPermission('grants:assign', 'global'));

  public readonly canAssign = computed(() =>
    this.availableScopes().some((scope) => this.access.hasPermission('grants:assign', scope)),
  );

  public readonly assignFormOpen = signal(false);

  public readonly availableScopes = computed<readonly AccessScope[]>(() =>
    this.canAssignGlobal() ? ['global', ...DEPARTMENTS.map((id) => departmentScope(id))] : [this.departmentScope()],
  );

  public readonly visibleUsers = computed(() =>
    this.usersList().filter((user) => this.inScope(user.departmentId, this.departmentScope())),
  );

  public readonly form = new FormGroup({
    userId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    roleId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    scope: new FormControl<AccessScope>('global', { nonNullable: true, validators: [Validators.required] }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    this.dataSource.filterPredicate = (grant, query) => {
      const searchable = `${this.userName(grant.userId)} ${this.roleName(grant.roleId)} ${grant.scope}`;
      return searchable.toLocaleLowerCase().includes(query);
    };
    this.dataSource.sortingDataAccessor = (grant, column) => {
      switch (column) {
        case 'userId':
          return this.userName(grant.userId);
        case 'roleId':
          return this.roleName(grant.roleId);
        case 'grantedBy':
          return this.userName(grant.grantedBy);
        default:
          return grant.scope;
      }
    };

    effect(() => {
      this.usersList();
      this.roles();
      this.dataSource.data = [...this.grants()];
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

    this.load();
  }

  public load(): void {
    this.loadError.set(null);
    void Promise.all([
      this.users.search(),
      this.access.loadRoles(),
      this.access.loadGrants(this.departmentScope()),
      this.access.loadMyAccess(),
    ])
      .then(() => this.form.controls.scope.setValue(this.availableScopes()[0] ?? 'global'))
      .catch(() => this.loadError.set('common.loadFailed'));
  }

  public toggleAssignForm(): void {
    this.assignFormOpen.update((open) => !open);
  }

  public onFilter(): void {
    this.dataSource.filter = this.filter.value.trim().toLocaleLowerCase();
  }

  public scopeKey(scope: AccessScope): string {
    return scope === 'global'
      ? 'access.scopes.global'
      : `access.scopes.department.${scope.slice('department:'.length)}`;
  }

  public userName(userId: string): string {
    return this.usersList().find((user) => user.id === userId)?.displayName ?? userId;
  }

  public roleName(roleId: string): string {
    return this.roles().find((role) => role.id === roleId)?.name ?? roleId;
  }

  public assign(): void {
    if (this.form.invalid) {
      return;
    }

    const { userId, roleId, scope, reason } = this.form.getRawValue();

    if (!this.access.hasPermission('grants:assign', scope)) {
      this.feedback.mutationDenied();
      return;
    }
    if (userId === this.auth.session()?.userId) {
      this.error.set('access.grants.selfGrant');
      return;
    }

    this.error.set(null);
    void this.access.assignRole({ userId: userId, roleId: roleId, scope: scope, reason: reason }).then(
      (request) => {
        this.pending.set(request.id);
        this.form.reset({ userId: '', roleId: '', scope: this.availableScopes()[0] ?? 'global', reason: '' });
        this.assignFormOpen.set(false);
        this.feedback.success('access.grants.assignRequested');
      },
      () => this.error.set('access.grants.failed'),
    );
  }

  public async revoke(grant: RoleAssignment): Promise<void> {
    if (!this.access.hasPermission('grants:revoke', grant.scope)) {
      this.feedback.mutationDenied();
      return;
    }

    if (grant.userId === this.auth.session()?.userId) {
      this.error.set('access.grants.selfRevoke');
      return;
    }

    const confirmed = await this.feedback.confirm({
      titleKey: 'access.grants.revokeConfirm.title',
      messageKey: 'access.grants.revokeConfirm.message',
      confirmKey: 'access.grants.revoke',
    });
    if (!confirmed) {
      return;
    }

    this.error.set(null);
    try {
      const request = await this.access.revokeRole(grant.id);
      this.pending.set(request.id);
      this.feedback.success('access.grants.revokeRequested');
    } catch {
      this.error.set('access.grants.failed');
    }
  }

  private inScope(departmentId: DepartmentId, scope: AccessScope): boolean {
    return scope === 'global' || scope === departmentScope(departmentId);
  }
}
