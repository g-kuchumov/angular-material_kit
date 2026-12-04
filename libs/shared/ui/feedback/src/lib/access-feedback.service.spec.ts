import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { provideTestTransloco } from '@amk/shared-testing';

import { AccessFeedbackService } from './access-feedback.service';
import { ConfirmDialog } from './confirm-dialog';

describe('AccessFeedbackService', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ providers: [provideTestTransloco()] }).compileComponents();
  });

  it('показывает отказ изменения в snackbar и сохраняет управление формой', () => {
    const snackBar = TestBed.inject(MatSnackBar);
    const open = vi.spyOn(snackBar, 'open');

    TestBed.inject(AccessFeedbackService).mutationDenied();

    expect(open).toHaveBeenCalledOnce();
    expect(open.mock.calls[0]?.[0]).toBe('access.denied.mutation');
  });

  it('показывает успешное изменение в snackbar', () => {
    const snackBar = TestBed.inject(MatSnackBar);
    const open = vi.spyOn(snackBar, 'open');

    TestBed.inject(AccessFeedbackService).success('access.roles.createRequested');

    expect(open.mock.calls[0]?.[0]).toBe('access.roles.createRequested');
  });

  it('confirm возвращает true только после явного подтверждения', async () => {
    const dialog = TestBed.inject(MatDialog);
    const open = vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as unknown as MatDialogRef<ConfirmDialog, boolean>);

    const confirmed = await TestBed.inject(AccessFeedbackService).confirm({
      titleKey: 'access.roles.deleteConfirm.title',
      messageKey: 'access.roles.deleteConfirm.message',
    });

    expect(confirmed).toBe(true);
    expect(open.mock.calls[0]?.[1]?.data).toMatchObject({
      title: 'access.roles.deleteConfirm.title',
      message: 'access.roles.deleteConfirm.message',
    });
  });

  it('confirm возвращает false при отмене', async () => {
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
      afterClosed: () => of(false),
    } as unknown as MatDialogRef<ConfirmDialog, boolean>);

    const confirmed = await TestBed.inject(AccessFeedbackService).confirm({
      titleKey: 'access.grants.revokeConfirm.title',
      messageKey: 'access.grants.revokeConfirm.message',
    });

    expect(confirmed).toBe(false);
  });
});
