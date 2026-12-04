import { Component, computed, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective, TranslocoService } from '@ngneat/transloco';

import { HintDialog, HintDialogData } from './hint-dialog';

/** Порог, после которого tooltip показывает только начало текста. */
const TOOLTIP_PREVIEW_LENGTH = 160;

/**
 * Знак вопроса рядом с заголовком или поясняемым блоком.
 * Короткий текст показывается в tooltip при наведении, длинный — открывается
 * в диалоге по клику, чтобы не превращать tooltip в простыню.
 */
@Component({
  selector: 'amk-hint-icon',
  imports: [MatIconButton, MatIcon, MatTooltip, TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <button
        class="hint-icon-button"
        [attr.aria-label]="t('common.hint.title')"
        [matTooltip]="tooltipText()"
        [matTooltipPosition]="'above'"
        (click)="open()"
        matIconButton
        type="button"
      >
        <mat-icon>help_outline</mat-icon>
      </button>
    </ng-container>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        margin-left: 0.35rem;
        vertical-align: middle;
      }

      .hint-icon-button {
        color: var(--mat-sys-on-surface-variant);
        height: 2rem;
        padding: 0;
        width: 2rem;
      }

      .hint-icon-button mat-icon {
        font-size: 1.25rem;
        height: 1.25rem;
        width: 1.25rem;
      }
    `,
  ],
})
export class HintIcon {
  private readonly dialog = inject(MatDialog);

  private readonly transloco = inject(TranslocoService);

  public readonly text = input.required<string>();

  public readonly tooltipText = computed(() => {
    const text = this.text();
    return text.length > TOOLTIP_PREVIEW_LENGTH ? `${text.slice(0, TOOLTIP_PREVIEW_LENGTH).trimEnd()}…` : text;
  });

  public open(): void {
    this.dialog.open(HintDialog, {
      ariaLabel: this.transloco.translate('common.hint.title'),
      autoFocus: 'dialog',
      restoreFocus: true,
      width: 'min(34rem, 92vw)',
      data: {
        title: this.transloco.translate('common.hint.title'),
        text: this.text(),
        closeLabel: this.transloco.translate('common.actions.close'),
      } satisfies HintDialogData,
    });
  }
}
