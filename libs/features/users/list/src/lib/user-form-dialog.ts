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

import { DepartmentId, Gender, UserSummary } from '@amk/domain-users-model';

export interface UserFormDialogData {
  readonly title: string;
  readonly user: UserSummary | null;
  readonly departments: readonly DepartmentId[];
}

export interface UserFormValue {
  readonly login: string;
  readonly email: string;
  readonly lastName: string;
  readonly firstName: string;
  readonly middleName?: string;
  readonly gender: Gender;
  readonly phone?: string;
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
            <mat-label id="user-form-login-label">{{ t('users.list.login') }}</mat-label>
            <input
              aria-labelledby="user-form-login-label"
              autocomplete="username"
              formControlName="login"
              matInput
              required
              type="text"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-last-name-label">{{ t('users.list.lastName') }}</mat-label>
            <input
              aria-labelledby="user-form-last-name-label"
              autocomplete="family-name"
              formControlName="lastName"
              matInput
              required
              type="text"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-first-name-label">{{ t('users.list.firstName') }}</mat-label>
            <input
              aria-labelledby="user-form-first-name-label"
              autocomplete="given-name"
              formControlName="firstName"
              matInput
              required
              type="text"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-middle-name-label">{{ t('users.list.middleName') }}</mat-label>
            <input
              aria-labelledby="user-form-middle-name-label"
              autocomplete="additional-name"
              formControlName="middleName"
              matInput
              type="text"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-gender-label">{{ t('users.list.gender') }}</mat-label>
            <mat-select aria-labelledby="user-form-gender-label" formControlName="gender" required>
              <mat-option value="male">{{ t('users.profile.genders.male') }}</mat-option>
              <mat-option value="female">{{ t('users.profile.genders.female') }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label id="user-form-phone-label">{{ t('users.list.phone') }}</mat-label>
            <input
              aria-labelledby="user-form-phone-label"
              autocomplete="tel"
              formControlName="phone"
              inputmode="tel"
              matInput
              type="tel"
            />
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
            @if (form.controls.email.hasError('required') || form.controls.email.hasError('email')) {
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
    login: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    middleName: new FormControl('', { nonNullable: true }),
    gender: new FormControl<Gender>('male', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true }),
    departmentId: new FormControl<DepartmentId>('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    if (this.data.user) {
      const { login, email, lastName, firstName, middleName, gender, phone, departmentId } = this.data.user;
      this.form.setValue({
        login,
        email,
        lastName,
        firstName,
        middleName: middleName ?? '',
        gender,
        phone: phone ?? '',
        departmentId,
      });
    }
  }

  public save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { login, email, lastName, firstName, middleName, gender, phone, departmentId } = this.form.getRawValue();
    this.dialogRef.close({
      login,
      email,
      lastName,
      firstName,
      middleName: middleName || undefined,
      gender,
      phone: phone || undefined,
      departmentId,
    });
  }

  public cancel(): void {
    this.dialogRef.close(undefined);
  }
}
