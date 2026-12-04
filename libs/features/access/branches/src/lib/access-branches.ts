import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatCheckbox, MatCheckboxChange } from '@angular/material/checkbox';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslocoDirective } from '@ngneat/transloco';

import { ACCESS_API } from '@amk/domain-access-api';
import { Permission } from '@amk/domain-access-model';
import { AUTH_API } from '@amk/domain-auth-api';
import { BRANCH_API } from '@amk/domain-branches-api';
import { Branch, BranchId } from '@amk/domain-branches-model';
import { HintIcon, ListState } from '@amk/shared-ui-feedback';
import { MatButton } from '@angular/material/button';

export type AccessLevel = 'none' | 'read' | 'write';

export interface BranchAccessRow {
  readonly branch: Branch;
  readonly students: AccessLevel;
  readonly dormitories: AccessLevel;
}

type ResourceKey = 'students' | 'dormitories';
type ActionKey = 'read' | 'update';

/**
 * Демонстрационная матрица доступа к данным филиалов.
 *
 * Это производное представление политики: уровень строки считается из прав
 * текущего пользователя. Итоговое решение принимает backend, клиент только
 * показывает, что разрешено сейчас.
 */
@Component({
  selector: 'amk-access-branches',
  imports: [
    ReactiveFormsModule,
    MatCheckbox,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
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
  templateUrl: './access-branches.html',
  styleUrl: './access-branches.scss',
})
export class AccessBranches {
  private readonly access = inject(ACCESS_API);

  private readonly branchesApi = inject(BRANCH_API);

  private readonly auth = inject(AUTH_API);

  public readonly branches = this.branchesApi.branches;

  public readonly loading = this.branchesApi.loading;

  public readonly loadError = signal<string | null>(null);

  public readonly filter = new FormControl('', { nonNullable: true });

  public readonly displayedColumns = ['branch', 'students', 'dormitories'];

  public readonly dataSource = new MatTableDataSource<BranchAccessRow>([]);

  private readonly paginator = viewChild(MatPaginator);

  private readonly sort = viewChild(MatSort);

  public readonly snapshot = this.access.snapshot;

  public readonly resourceControl = new FormControl<ResourceKey>('students', { nonNullable: true });

  public readonly actionControl = new FormControl<ActionKey>('read', { nonNullable: true });

  public readonly allBranchesControl = new FormControl(false, { nonNullable: true });

  public readonly selectedBranches = signal<readonly BranchId[]>([]);

  private readonly resource = toSignal(this.resourceControl.valueChanges, { initialValue: this.resourceControl.value });

  private readonly action = toSignal(this.actionControl.valueChanges, { initialValue: this.actionControl.value });

  public readonly allBranches = toSignal(this.allBranchesControl.valueChanges, {
    initialValue: this.allBranchesControl.value,
  });

  private readonly departmentId = computed(() => this.auth.session()?.departmentId);

  public readonly allBranchesGranted = computed(() => this.snapshot()?.branchScopes.includes('all') ?? false);

  public readonly checkBranches = computed<readonly BranchId[]>(() =>
    this.allBranches() ? this.branches().map((branch) => branch.id) : this.selectedBranches(),
  );

  public readonly rows = computed<readonly BranchAccessRow[]>(() =>
    this.branches().map((branch) => ({
      branch,
      students: this.level('students:read', 'students:update', branch.id),
      dormitories: this.level('dormitories:read', 'dormitories:update', branch.id),
    })),
  );

  public readonly verdict = computed<boolean | null>(() => {
    const branchIds = this.checkBranches();
    if (!branchIds.length) {
      return null;
    }

    const permission = `${this.resource()}:${this.action()}` as Permission;
    return this.access.hasBranchPermission(permission, {
      branchIds,
      departmentId: this.departmentId(),
    });
  });

  constructor() {
    this.dataSource.filterPredicate = ({ branch }, query) =>
      [branch.name, branch.code, branch.city ?? ''].some((value) => value.toLocaleLowerCase().includes(query));
    this.dataSource.sortingDataAccessor = (row, column) =>
      column === 'branch'
        ? `${row.branch.name} ${row.branch.code} ${row.branch.city ?? ''}`
        : row[column as 'students' | 'dormitories'];

    effect(() => {
      this.dataSource.data = [...this.rows()];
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
    void Promise.all([this.branchesApi.loadBranches(), this.access.loadMyAccess()]).catch(() =>
      this.loadError.set('common.loadFailed'),
    );
  }

  public onFilter(): void {
    this.dataSource.filter = this.filter.value.trim().toLocaleLowerCase();
  }

  public levelKey(level: AccessLevel): string {
    return `access.branches.levels.${level}`;
  }

  public verdictKey(): string {
    if (this.verdict() === null) {
      return 'access.branches.choose';
    }
    return this.verdict() ? 'access.branches.allowed' : 'access.branches.denied';
  }

  public toggleBranch(branchId: BranchId, event: MatCheckboxChange): void {
    this.selectedBranches.update((ids) => (event.checked ? [...ids, branchId] : ids.filter((id) => id !== branchId)));
  }

  private level(read: Permission, update: Permission, branchId: BranchId): AccessLevel {
    const resource = { branchIds: [branchId], departmentId: this.departmentId() };
    if (this.access.hasBranchPermission(update, resource)) {
      return 'write';
    }
    return this.access.hasBranchPermission(read, resource) ? 'read' : 'none';
  }
}
