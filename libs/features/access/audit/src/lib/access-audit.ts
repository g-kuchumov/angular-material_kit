import { ACCESS_API } from '@amk/domain-access-api';
import { USERS_API } from '@amk/domain-users-api';
import { UserId } from '@amk/domain-users-model';
import { Component, effect, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective } from '@ngneat/transloco';

import { HintIcon, ListState } from '@amk/shared-ui-feedback';
import { MatButton } from '@angular/material/button';

/** Журнал только для чтения: у клиента нет контракта на изменение событий. */
@Component({
  selector: 'amk-access-audit',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatInput,
    MatPaginator,
    MatSortModule,
    MatTableModule,
    MatTooltip,
    TranslocoDirective,
    HintIcon,
    ListState,
    FormsModule,
    MatButton,
  ],
  templateUrl: './access-audit.html',
  styleUrl: './access-audit.scss',
})
export class AccessAudit {
  private readonly access = inject(ACCESS_API);

  private readonly users = inject(USERS_API);

  public readonly events = this.access.audit;

  public readonly usersList = this.users.users;

  public readonly displayedColumns = ['occurredAt', 'actorId', 'action', 'target', 'traceId'];

  public readonly dataSource = new MatTableDataSource([...this.access.audit()]);

  private readonly paginator = viewChild(MatPaginator);

  private readonly sort = viewChild(MatSort);

  public readonly loading = this.access.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly filter = new FormControl('', { nonNullable: true });

  constructor() {
    this.dataSource.filterPredicate = (event, query) =>
      [event.action, event.targetId, event.traceId, event.targetType, this.actorName(event.actorId)]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query);
    this.dataSource.sortingDataAccessor = (event, column) => {
      switch (column) {
        case 'actorId':
          return this.actorName(event.actorId);
        case 'target':
          return `${event.targetType} ${event.targetId}`;
        case 'occurredAt':
          return event.occurredAt;
        case 'action':
          return event.action;
        case 'traceId':
          return event.traceId;
        default:
          return event.id;
      }
    };

    effect(() => {
      this.usersList();
      this.dataSource.data = [...this.events()];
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
    void Promise.all([this.users.search(), this.access.loadAudit()]).catch(() =>
      this.loadError.set('common.loadFailed'),
    );
  }

  public onFilter(): void {
    this.dataSource.filter = this.filter.value.trim().toLocaleLowerCase();
  }

  public actorName(actorId: UserId): string {
    return this.usersList().find((user) => user.id === actorId)?.displayName ?? actorId;
  }
}
