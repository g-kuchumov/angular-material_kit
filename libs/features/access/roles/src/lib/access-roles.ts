import { ACCESS_API } from '@amk/domain-access-api';
import { PERMISSION_CATALOG, Permission, Role } from '@amk/domain-access-model';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslocoDirective } from '@ngneat/transloco';

import { AccessFeedbackService, ListState } from '@amk/shared-ui-feedback';

/**
 * Управление ролями. Каталог прав неизменяем, а каждое изменение роли
 * порождает заявку на подписание — прямого «суперадминского» вызова нет.
 */
@Component({
  selector: 'amk-access-roles',
  imports: [
    ReactiveFormsModule,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    TranslocoDirective,
    ListState,
  ],
  templateUrl: './access-roles.html',
  styleUrl: './access-roles.scss',
})
export class AccessRoles {
  private readonly access = inject(ACCESS_API);

  private readonly feedback = inject(AccessFeedbackService);

  public readonly catalog = PERMISSION_CATALOG;

  public readonly roles = this.access.roles;

  public readonly loading = this.access.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly pending = signal<string | null>(null);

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
    this.load();
  }

  public load(): void {
    this.loadError.set(null);
    void this.access.loadRoles().catch(() => this.loadError.set('common.loadFailed'));
  }

  public selectRole(role: Role): void {
    this.editForm.setValue({ roleId: role.id, permissions: [...role.permissions] });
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
