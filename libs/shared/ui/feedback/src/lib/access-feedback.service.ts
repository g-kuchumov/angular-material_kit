import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@ngneat/transloco';
import { firstValueFrom } from 'rxjs';

import { AccessDeniedDialog, AccessDeniedDialogData } from './access-denied-dialog';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

export interface ConfirmOptions {
  readonly titleKey: string;
  readonly messageKey: string;
  readonly confirmKey?: string;
  readonly cancelKey?: string;
  readonly destructive?: boolean;
}

/**
 * Единая точка обратной связи по действиям пользователя.
 *
 * Переход в раздел прерывается модальным окном: оно не теряет контекст
 * текущей страницы и не уводит пользователя на другую страницу. Изменение
 * данных получает snackbar: форма и введённые значения остаются на месте.
 * Необратимые действия требуют подтверждения; успех подтверждается snackbar.
 */
@Injectable({ providedIn: 'root' })
export class AccessFeedbackService {
  private readonly dialog = inject(MatDialog);

  private readonly snackBar = inject(MatSnackBar);

  private readonly transloco = inject(TranslocoService);

  /** Показывает окно и ждёт закрытия, чтобы гард не завершал навигацию раньше ответа пользователя. */
  public navigationDenied(messageKey = 'access.denied.navigation.message'): Promise<void> {
    const data: AccessDeniedDialogData = {
      title: this.transloco.translate('access.denied.navigation.title'),
      message: this.transloco.translate(messageKey),
      confirmLabel: this.transloco.translate('access.denied.navigation.confirm'),
    };

    const dialogRef = this.dialog.open(AccessDeniedDialog, {
      data,
      ariaLabel: data.title,
      autoFocus: 'dialog',
      restoreFocus: true,
      width: 'min(28rem, 90vw)',
    });

    return firstValueFrom(dialogRef.afterClosed()).then(() => undefined);
  }

  public mutationDenied(messageKey = 'access.denied.mutation'): void {
    this.snackBar.open(this.transloco.translate(messageKey), this.transloco.translate('common.dismiss'), {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      politeness: 'assertive',
    });
  }

  /** Возвращает true только после явного подтверждения; отмена не выполняет действие. */
  public confirm(options: ConfirmOptions): Promise<boolean> {
    const data: ConfirmDialogData = {
      title: this.transloco.translate(options.titleKey),
      message: this.transloco.translate(options.messageKey),
      confirmLabel: this.transloco.translate(options.confirmKey ?? 'common.confirm'),
      cancelLabel: this.transloco.translate(options.cancelKey ?? 'common.cancel'),
      destructive: options.destructive ?? true,
    };

    const dialogRef = this.dialog.open(ConfirmDialog, {
      data,
      ariaLabel: data.title,
      autoFocus: 'dialog',
      restoreFocus: true,
      width: 'min(28rem, 90vw)',
    });

    return firstValueFrom(dialogRef.afterClosed()).then((result) => result === true);
  }

  /** Короткое подтверждение успешного изменения, не блокирующее форму. */
  public success(messageKey: string): void {
    this.snackBar.open(this.transloco.translate(messageKey), this.transloco.translate('common.dismiss'), {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      politeness: 'polite',
    });
  }

  /** Сообщение об ошибке API с трассировкой, чтобы пользователь мог передать её в поддержку. */
  public error(messageKey: string, params: Record<string, unknown> = {}): void {
    this.snackBar.open(this.transloco.translate(messageKey, params), this.transloco.translate('common.dismiss'), {
      duration: 8000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      politeness: 'assertive',
    });
  }
}
