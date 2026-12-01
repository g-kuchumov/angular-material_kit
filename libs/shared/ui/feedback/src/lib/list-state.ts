import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { TranslocoDirective } from '@ngneat/transloco';

/**
 * Единое состояние списка: загрузка, ошибка загрузки или пустой результат.
 * Компонент ничего не загружает сам — родитель передаёт сигналы и обработчик retry.
 */
@Component({
  selector: 'amk-list-state',
  imports: [MatButton, MatProgressSpinner, TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      @if (loading()) {
        <p class="list-state" role="status">
          <mat-spinner [diameter]="20" aria-hidden="true" />
          <span>{{ t('common.loading') }}</span>
        </p>
      } @else if (errorKey(); as key) {
        <p class="list-state list-state-error" role="alert">
          <span>{{ t(key) }}</span>
          <button (click)="retry.emit()" matButton type="button">{{ t('common.retry') }}</button>
        </p>
      } @else if (empty()) {
        <p class="list-state" role="status">{{ t(emptyKey()) }}</p>
      }
    </ng-container>
  `,
  styles: [
    `
      .list-state {
        align-items: center;
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin: 1rem 0;
      }

      .list-state-error {
        color: var(--mat-sys-error);
      }
    `,
  ],
})
export class ListState {
  public readonly loading = input(false);

  public readonly errorKey = input<string | null>(null);

  public readonly empty = input(false);

  public readonly emptyKey = input.required<string>();

  public readonly retry = output();
}
