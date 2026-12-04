import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';

import { provideTestTransloco } from '@amk/shared-testing';

import { HintIcon } from './hint-icon';

describe('HintIcon', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HintIcon],
      providers: [provideTestTransloco()],
    }).compileComponents();
  });

  it('показывает короткий текст в tooltip', () => {
    const fixture = TestBed.createComponent(HintIcon);
    fixture.componentRef.setInput('text', 'Короткое пояснение');
    fixture.detectChanges();

    expect(fixture.componentInstance.tooltipText()).toBe('Короткое пояснение');
  });

  it('обрезает длинный текст и открывает полное пояснение в диалоге', () => {
    const dialog = TestBed.inject(MatDialog);
    const open = vi.spyOn(dialog, 'open');
    const longText = 'Длинное пояснение '.repeat(20);

    const fixture = TestBed.createComponent(HintIcon);
    fixture.componentRef.setInput('text', longText);
    fixture.detectChanges();

    expect(fixture.componentInstance.tooltipText().endsWith('…')).toBe(true);
    expect(fixture.componentInstance.tooltipText().length).toBeLessThan(longText.length);

    fixture.componentInstance.open();

    expect(open).toHaveBeenCalledOnce();
  });
});
