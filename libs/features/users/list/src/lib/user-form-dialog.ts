import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslocoDirective } from '@ngneat/transloco';

import { DepartmentId, UserSummary } from '@amk/domain-users-model';

export interface UserFormDialogData {
  readonly title: string;
  readonly user: UserSummary | null;
  readonly departments: readonly DepartmentId[];
}

export interface UserFormValue {
  readonly email: string;
  readonly displayName: string;
  readonly departmentId: DepartmentId;
}

/** Форма создания и редактирования карточки пользователя. */
@Component({
  selector: 'amk-user-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButton,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatSelect,
    MatOption,
    TranslocoDirective,
  ],
  template: `
    <ng-container *transloco="let t">
      <h2 mat-dialog-title>{{ data.title }}</h2>

      <mat-dialog-content>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <mat-form-field appearance="outline">
            <mat-label id="user-form-name-label">{{ t('users.list.name') }}</mat-label>
            <input aria-labelledby="user-form-name-label" formControlName="displayName" matInput required type="text" />
            @if (form.controls.displayName.hasError('required')) {
              <mat-error>{{ t('users.list.nameRequired') }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-email-label">{{ t('users.list.email') }}</mat-label>
            <input
              aria-labelledby="user-form-email-label"
              autocomplete="email"
              formControlName="email"
              matInput
              required
              type="email"
            />
            @if (form.controls.email.hasError('required')) {
              <mat-error>{{ t('users.list.emailRequired') }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-department-label">{{ t('users.list.department') }}</mat-label>
            <mat-select aria-labelledby="user-form-department-label" formControlName="departmentId" required>
              @for (department of data.departments; track department) {
                <mat-option [value]="department">{{ t('users.profile.departments.' + department) }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </form>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button (click)="cancel()" matButton type="button">{{ t('users.list.cancel') }}</button>
        <button (click)="save()" matButton="filled" type="button">{{ t('users.list.save') }}</button>
      </mat-dialog-actions>
    </ng-container>
  `,
  styles: [
    `
      mat-dialog-content form {
        display: grid;
        gap: 0.5rem;
        min-width: min(24rem, 80vw);
      }
    `,
  ],
})
export class UserFormDialog {
  private readonly dialogRef = inject(MatDialogRef) as MatDialogRef<UserFormDialog, UserFormValue | undefined>;

  public readonly data = inject<UserFormDialogData>(MAT_DIALOG_DATA);

  public readonly form = new FormGroup({
    displayName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    departmentId: new FormControl<DepartmentId>('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    if (this.data.user) {
      const { displayName, email, departmentId } = this.data.user;
      this.form.setValue({ displayName, email, departmentId });
    }
  }

  public save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.dialogRef.close(this.form.getRawValue());
  }

  public cancel(): void {
    this.dialogRef.close(undefined);
  }
}
