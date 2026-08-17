import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StakeholderModalComponent } from './stakeholder-modal.component';

describe('StakeholderModalComponent', () => {
  const create = (emailValidator: (email: string) => string | null = () => null) => {
    const fixture = TestBed.createComponent(StakeholderModalComponent);
    fixture.componentRef.setInput('emailValidator', emailValidator);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [StakeholderModalComponent],
      providers: [provideRouter([])],
    });
  });

  describe('add mode', () => {
    it('requires a valid firstname.lastname@amalitech.com email format', () => {
      const fixture = create();
      fixture.componentInstance['email'].set('not-an-email');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('rejects an email outside the company domain', () => {
      const fixture = create();
      fixture.componentInstance['email'].set('jane.client@client.com');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('rejects an email missing the firstname.lastname shape', () => {
      const fixture = create();
      fixture.componentInstance['email'].set('janeclient@amalitech.com');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('rejects an email flagged by the custom validator', () => {
      const fixture = create(() => 'Email already exists.');
      fixture.componentInstance['email'].set('jane.client@amalitech.com');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('emits the trimmed email on confirm', () => {
      const fixture = create();
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['email'].set('  jane.client@amalitech.com  ');
      fixture.componentInstance['onConfirm']();
      expect(emitted).toEqual([{ email: 'jane.client@amalitech.com' }]);
    });

    it('does not emit when invalid', () => {
      const fixture = create();
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['onConfirm']();
      expect(emitted).toHaveLength(0);
    });
  });
});
