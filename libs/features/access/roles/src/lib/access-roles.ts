import { ACCESS_API } from '@amk/domain-access-api';
import { Permission, PERMISSION_CATALOG, Role } from '@amk/domain-access-model';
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

/**
 * Управление ролями. Каталог прав неизменяем, а каждое изменение роли
 * порождает заявку на подписание — прямого «суперадминского» вызова нет.
 */
@Component({
  selector: 'amk-access-roles',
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
  templateUrl: './access-roles.html',
  styleUrl: './access-roles.scss',
})
export class AccessRoles {
  private readonly access = inject(ACCESS_API);

  private readonly feedback = inject(AccessFeedbackService);

  public readonly catalog = PERMISSION_CATALOG;

  public readonly roles = this.access.roles;

  public readonly filter = new FormControl('', { nonNullable: true });

  public readonly displayedColumns = ['code', 'name', 'permissions', 'actions'];

  public readonly dataSource = new MatTableDataSource<Role>([]);

  private readonly paginator = viewChild(MatPaginator);

  private readonly sort = viewChild(MatSort);

  public readonly loading = this.access.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly pending = signal<string | null>(null);

  public readonly createFormOpen = signal(false);

  public readonly editFormOpen = signal(false);

  public readonly canCreate = computed(() => this.access.hasPermission('roles:create'));

  public readonly canUpdate = computed(() => this.access.hasPermission('roles:update'));

  public readonly canDelete = computed(() => this.access.hasPermission('roles:delete'));

  public readonly createForm = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    permissions: new FormControl<Permission[]>([], { nonNullable: true }),
  });

  public readonly editForm = new FormGroup({
    roleId: new FormControl('', { nonNullable: true }),
    permissions: new FormControl<Permission[]>([], { nonNullable: true }),
  });

  constructor() {
    this.dataSource.filterPredicate = (role, query) => {
      const searchable = `${role.name} ${role.code} ${role.permissions.join(' ')}`.toLocaleLowerCase();
      return searchable.includes(query);
    };

    effect(() => {
      this.dataSource.data = [...this.roles()];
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
    void this.access.loadRoles().catch(() => this.loadError.set('common.loadFailed'));
  }

  public selectRole(role: Role): void {
    this.editForm.setValue({ roleId: role.id, permissions: [...role.permissions] });
    this.createFormOpen.set(false);
    this.editFormOpen.set(true);
  }

  public openCreateForm(): void {
    this.editFormOpen.set(false);
    this.createFormOpen.update((open) => !open);
  }

  public closeForms(): void {
    this.createFormOpen.set(false);
    this.editFormOpen.set(false);
  }

  public onFilter(): void {
    this.dataSource.filter = this.filter.value.trim().toLocaleLowerCase();
  }

  public createRole(): void {
    if (!this.canCreate()) {
      this.feedback.mutationDenied();
      return;
    }

    if (this.createForm.invalid) {
      return;
    }

    const { code, name, permissions } = this.createForm.getRawValue();
    void this.access
      .createRole({ code: code, name: name, permissions: permissions, sensitive: true })
      .then((request) => {
        this.pending.set(request.id);
        this.createForm.reset({ code: '', name: '', permissions: [] });
        this.createFormOpen.set(false);
        this.feedback.success('access.roles.createRequested');
      });
  }

  public updateRole(): void {
    if (!this.canUpdate()) {
      this.feedback.mutationDenied();
      return;
    }

    const { roleId, permissions } = this.editForm.getRawValue();
    if (!roleId) {
      return;
    }

    void this.access.updateRolePermissions(roleId, permissions).then((request) => {
      this.pending.set(request.id);
      this.editFormOpen.set(false);
      this.feedback.success('access.roles.updateRequested');
    });
  }

  public async deleteRole(roleId: string): Promise<void> {
    if (!this.canDelete()) {
      this.feedback.mutationDenied();
      return;
    }

    const confirmed = await this.feedback.confirm({
      titleKey: 'access.roles.deleteConfirm.title',
      messageKey: 'access.roles.deleteConfirm.message',
      confirmKey: 'access.roles.delete',
    });
    if (!confirmed) {
      return;
    }

    const request = await this.access.deleteRole(roleId);
    this.pending.set(request.id);
    this.feedback.success('access.roles.deleteRequested');
  }
}
