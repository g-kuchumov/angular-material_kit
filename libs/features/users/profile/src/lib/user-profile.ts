import { USERS_API } from '@amk/domain-users-api';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslocoDirective } from '@ngneat/transloco';

import { AccessFeedbackService, HintIcon } from '@amk/shared-ui-feedback';

/**
 * Самообслуживание: пользователь видит свою карточку.
 * Менять можно только контактные данные; ФИО и идентификацию меняет администратор.
 */
@Component({
  selector: 'amk-user-profile',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatButton, TranslocoDirective, HintIcon],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.scss',
})
export class UserProfile {
  private readonly users = inject(USERS_API);

  private readonly feedback = inject(AccessFeedbackService);

  public readonly user = this.users.currentUser;

  public readonly editing = signal(false);

  public readonly avatarLoadFailed = signal(false);

  public readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: new FormControl('', { nonNullable: true }),
    avatarUrl: new FormControl('', { nonNullable: true }),
  });

  public initials(): string {
    const current = this.user();
    if (!current) {
      return '';
    }
    return `${current.firstName.charAt(0)}${current.lastName.charAt(0)}`.toUpperCase();
  }

  public onAvatarError(): void {
    this.avatarLoadFailed.set(true);
  }

  constructor() {
    void this.users.loadCurrentUser().then(() => this.resetForm());
  }

  public startEditing(): void {
    this.resetForm();
    this.editing.set(true);
  }

  public cancelEditing(): void {
    this.resetForm();
    this.editing.set(false);
  }

  public onSubmit(): void {
    if (this.form.invalid) {
      return;
    }

    const { email, phone, avatarUrl } = this.form.getRawValue();
    void this.users.updateProfile({ email, phone, avatarUrl }).then(
      () => {
        this.editing.set(false);
        this.feedback.success('users.profile.saved');
      },
      () => this.feedback.error('users.profile.saveFailed'),
    );
  }

  private resetForm(): void {
    const current = this.user();
    this.form.setValue({
      email: current?.email ?? '',
      phone: current?.phone ?? '',
      avatarUrl: current?.avatarUrl ?? '',
    });
  }
}
