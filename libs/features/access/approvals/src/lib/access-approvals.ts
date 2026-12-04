import { ACCESS_API } from '@amk/domain-access-api';
import { AccessRequest, AccessScope } from '@amk/domain-access-model';
import { AUTH_API } from '@amk/domain-auth-api';
import { USERS_API } from '@amk/domain-users-api';
import { UserId } from '@amk/domain-users-model';
import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective } from '@ngneat/transloco';

import { AccessFeedbackService, HintIcon, ListState } from '@amk/shared-ui-feedback';

/**
 * Заявки на чувствительные изменения доступа. Подписать может только другой
 * пользователь: инициатор своей заявки не видит кнопок решения.
 */
@Component({
  selector: 'amk-access-approvals',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatInput,
    MatButton,
    MatIconButton,
    MatIcon,
    MatPaginator,
    MatSortModule,
    MatTableModule,
    MatTooltip,
    TranslocoDirective,
    HintIcon,
    ListState,
    FormsModule,
  ],
  templateUrl: './access-approvals.html',
  styleUrl: './access-approvals.scss',
})
export class AccessApprovals {
  private readonly access = inject(ACCESS_API);

  private readonly users = inject(USERS_API);

  private readonly auth = inject(AUTH_API);

  private readonly feedback = inject(AccessFeedbackService);

  public readonly requests = this.access.requests;

  public readonly filter = new FormControl('', { nonNullable: true });

  public readonly pendingColumns = ['id', 'kind', 'initiator', 'target', 'reason', 'actions'];

  public readonly historyColumns = ['id', 'kind', 'initiator', 'reason', 'status', 'approver'];

  public readonly pendingDataSource = new MatTableDataSource<AccessRequest>([]);

  public readonly historyDataSource = new MatTableDataSource<AccessRequest>([]);

  private readonly pendingPaginator = viewChild<MatPaginator>('pendingPaginator');

  private readonly pendingSort = viewChild<MatSort>('pendingSort');

  private readonly historyPaginator = viewChild<MatPaginator>('historyPaginator');

  private readonly historySort = viewChild<MatSort>('historySort');

  public readonly usersList = this.users.users;

  public readonly loading = this.access.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly pendingRequests = computed(() => this.requests().filter((request) => request.status === 'PENDING'));

  public readonly historyRequests = computed(() => this.requests().filter((request) => request.status !== 'PENDING'));

  public readonly canApprove = computed(() => this.access.hasPermission('access:approve'));

  public readonly error = signal<string | null>(null);

  public readonly message = signal<string | null>(null);

  public readonly rejectForm = new FormGroup({
    requestId: new FormControl('', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    const filterRequest = (request: AccessRequest, query: string): boolean => {
      const target = [request.target.userId, request.target.roleId, request.target.scope, request.target.assignmentId]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase();
      return [request.id, request.kind, request.status, request.requestedBy, request.reason, target]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query);
    };
    this.pendingDataSource.filterPredicate = filterRequest;
    this.historyDataSource.filterPredicate = filterRequest;
    this.pendingDataSource.sortingDataAccessor = (request, column) => this.sortValue(request, column);
    this.historyDataSource.sortingDataAccessor = (request, column) => this.sortValue(request, column);

    effect(() => {
      const requests = this.requests();
      this.pendingDataSource.data = requests.filter((request) => request.status === 'PENDING');
      this.historyDataSource.data = requests.filter((request) => request.status !== 'PENDING');
    });

    effect(() => {
      const pendingPaginator = this.pendingPaginator();
      const pendingSort = this.pendingSort();
      const historyPaginator = this.historyPaginator();
      const historySort = this.historySort();
      if (pendingPaginator) {
        this.pendingDataSource.paginator = pendingPaginator;
      }
      if (pendingSort) {
        this.pendingDataSource.sort = pendingSort;
      }
      if (historyPaginator) {
        this.historyDataSource.paginator = historyPaginator;
      }
      if (historySort) {
        this.historyDataSource.sort = historySort;
      }
    });

    this.load();
  }

  public load(): void {
    this.loadError.set(null);
    void Promise.all([this.users.search(), this.access.loadRequests(), this.access.loadMyAccess()]).catch(() =>
      this.loadError.set('common.loadFailed'),
    );
  }

  public onFilter(): void {
    const query = this.filter.value.trim().toLocaleLowerCase();
    this.pendingDataSource.filter = query;
    this.historyDataSource.filter = query;
  }

  public canDecide(request: AccessRequest): boolean {
    return request.status === 'PENDING' && request.requestedBy !== this.auth.session()?.userId;
  }

  public userName(userId: UserId): string {
    return this.usersList().find((user) => user.id === userId)?.displayName ?? userId;
  }

  public kindKey(request: AccessRequest): string {
    return `access.requests.kinds.${request.kind}`;
  }

  public statusKey(request: AccessRequest): string {
    return `access.requests.statuses.${request.status}`;
  }

  public scopeKey(scope: AccessScope): string {
    return scope === 'global'
      ? 'access.scopes.global'
      : `access.scopes.department.${scope.slice('department:'.length)}`;
  }

  private sortValue(request: AccessRequest, column: string): string {
    switch (column) {
      case 'initiator':
        return this.userName(request.requestedBy);
      case 'approver':
        return request.approverId ? this.userName(request.approverId) : '';
      case 'status':
        return request.status;
      case 'kind':
        return request.kind;
      case 'reason':
        return request.reason;
      default:
        return request.id;
    }
  }

  public approve(request: AccessRequest): void {
    if (!this.canApprove()) {
      this.feedback.mutationDenied();
      return;
    }

    if (!this.canDecide(request)) {
      this.error.set('access.approvals.selfApprove');
      return;
    }

    this.error.set(null);
    this.message.set(null);
    void this.access.approveRequest(request.id).then(
      () => {
        this.message.set('access.approvals.approved');
        this.feedback.success('access.approvals.approved');
        void this.access.loadMyAccess();
      },
      () => this.error.set('access.approvals.failed'),
    );
  }

  public startReject(request: AccessRequest): void {
    if (!this.canApprove()) {
      this.feedback.mutationDenied();
      return;
    }

    if (!this.canDecide(request)) {
      this.error.set('access.approvals.selfApprove');
      return;
    }

    this.error.set(null);
    this.rejectForm.setValue({ requestId: request.id, reason: '' });
  }

  public reject(): void {
    if (!this.canApprove()) {
      this.feedback.mutationDenied();
      return;
    }

    if (this.rejectForm.invalid) {
      return;
    }

    const { requestId, reason } = this.rejectForm.getRawValue();
    const request = this.requests().find((item) => item.id === requestId);
    if (!request || !this.canDecide(request)) {
      this.error.set('access.approvals.selfApprove');
      return;
    }

    this.error.set(null);
    this.message.set(null);
    void this.access.rejectRequest(requestId, reason).then(
      () => {
        this.message.set('access.approvals.rejected');
        this.feedback.success('access.approvals.rejected');
        this.rejectForm.reset({ requestId: '', reason: '' });
      },
      () => this.error.set('access.approvals.failed'),
    );
  }
}
