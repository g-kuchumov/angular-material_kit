import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { provideTestTransloco } from '@amk/shared-testing';
import { ListState } from './list-state';

describe('ListState', () => {
  let fixture: ComponentFixture<ListState>;

  const text = (): string => (fixture.debugElement.nativeElement as HTMLElement).textContent;

  const retryButton = (): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button')).nativeElement as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListState],
      providers: [provideTestTransloco()],
    }).compileComponents();

    fixture = TestBed.createComponent(ListState);
    fixture.componentRef.setInput('emptyKey', 'users.list.empty');
  });

  it('показывает состояние загрузки', async () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text()).toContain('common.loading');
  });

  it('показывает сообщение о пустом списке', async () => {
    fixture.componentRef.setInput('empty', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text()).toContain('users.list.empty');
  });

  it('показывает ошибку и позволяет повторить загрузку', async () => {
    const retry = vi.fn();
    fixture.componentInstance.retry.subscribe(retry);
    fixture.componentRef.setInput('errorKey', 'common.loadFailed');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text()).toContain('common.loadFailed');
    retryButton().click();
    expect(retry).toHaveBeenCalledOnce();
  });
});
