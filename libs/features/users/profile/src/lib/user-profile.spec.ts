import { TestBed } from '@angular/core/testing';

import { provideTestApp } from '@amk/shared-testing';
import { AccessFeedbackService } from '@amk/shared-ui-feedback';
import { UserProfile } from './user-profile';

describe('UserProfile', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserProfile],
      providers: [provideTestApp()],
    }).compileComponents();
  });

  it('открывает форму только по кнопке и сохраняет контактные данные', async () => {
    const success = vi.spyOn(TestBed.inject(AccessFeedbackService), 'success');
    const fixture = TestBed.createComponent(UserProfile);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.user()?.id).toBe('test-user');
    expect(fixture.componentInstance.editing()).toBe(false);
    expect(element.querySelector('.profile-edit')).toBeNull();
    expect(element.querySelector('.profile-photo-column .profile-domain')).toBeNull();
    expect(element.querySelector('.profile-main-column .profile-domain')).not.toBeNull();

    fixture.componentInstance.startEditing();
    fixture.detectChanges();

    expect(fixture.componentInstance.editing()).toBe(true);
    expect(element.querySelector('.profile-edit')).not.toBeNull();

    fixture.componentInstance.form.setValue({
      email: 'new@example.com',
      phone: '+7 900 111-11-11',
      avatarUrl: '',
    });
    fixture.componentInstance.onSubmit();
    await fixture.whenStable();

    expect(fixture.componentInstance.user()?.displayName).toBe('Тестовый Пользователь');
    expect(fixture.componentInstance.user()?.email).toBe('new@example.com');
    expect(fixture.componentInstance.user()?.phone).toBe('+7 900 111-11-11');
    expect(success).toHaveBeenCalledWith('users.profile.saved');
    expect(fixture.componentInstance.editing()).toBe(false);
  });

  it('отменяет редактирование без сохранения', async () => {
    const fixture = TestBed.createComponent(UserProfile);
    await fixture.whenStable();

    fixture.componentInstance.startEditing();
    fixture.componentInstance.form.controls.email.setValue('draft@example.com');
    fixture.componentInstance.cancelEditing();

    expect(fixture.componentInstance.editing()).toBe(false);
    expect(fixture.componentInstance.user()?.email).toBe('test@amk.local');
  });
});
