import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';

export interface HintDialogData {
  readonly title: string;
  readonly text: string;
  readonly closeLabel: string;
}

/** Полное пояснение: открывается, когда текст не помещается в tooltip. */
@Component({
  selector: 'amk-hint-dialog',
  imports: [MatButton, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p class="hint-text">{{ data.text }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-dialog-close matButton="filled" type="button">{{ data.closeLabel }}</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .hint-text {
        margin: 0;
        white-space: pre-line;
      }
    `,
  ],
})
export class HintDialog {
  public readonly data = inject<HintDialogData>(MAT_DIALOG_DATA);
}
