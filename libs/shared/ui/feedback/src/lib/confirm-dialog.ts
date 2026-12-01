import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';

export interface ConfirmDialogData {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly destructive?: boolean;
}

/** Подтверждение необратимого действия: удаление, отзыв доступа, блокировка. */
@Component({
  selector: 'amk-confirm-dialog',
  imports: [MatButton, MatDialogTitle, MatDialogContent, MatDialogActions],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>

    <mat-dialog-content>
      <p>{{ data.message }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button (click)="cancel()" matButton type="button">{{ data.cancelLabel }}</button>
      <button
        [attr.data-destructive]="data.destructive ? 'true' : null"
        (click)="confirm()"
        matButton="filled"
        type="button"
      >
        {{ data.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      mat-dialog-content p {
        margin: 0;
      }

      [data-destructive='true'] {
        --mat-button-filled-container-color: var(--mat-sys-error);
        --mat-button-filled-label-text-color: var(--mat-sys-on-error);
      }
    `,
  ],
})
export class ConfirmDialog {
  private readonly dialogRef = inject(MatDialogRef) as MatDialogRef<ConfirmDialog, boolean>;

  public readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  public confirm(): void {
    this.dialogRef.close(true);
  }

  public cancel(): void {
    this.dialogRef.close(false);
  }
}
