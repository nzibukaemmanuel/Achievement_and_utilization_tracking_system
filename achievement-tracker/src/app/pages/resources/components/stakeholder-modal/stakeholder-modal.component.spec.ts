import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StakeholderModalComponent } from './stakeholder-modal.component';
import type { Stakeholder } from '@core/types/stakeholder.types';

const stakeholder: Stakeholder = {
  id: 's-1',
  name: 'Jane Client',
  email: 'jane.client@amalitech.com',
  projectIds: [],
};

describe('StakeholderModalComponent', () => {
  const create = (
    input: Stakeholder | null = null,
    emailValidator: (email: string) => string | null = () => null,
  ) => {
    const fixture = TestBed.createComponent(StakeholderModalComponent);
    fixture.componentRef.setInput('stakeholder', input);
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
      const fixture = create(null, () => 'Email already exists.');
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

  describe('edit mode', () => {
    it('seeds the email field from the existing stakeholder', () => {
      const fixture = create(stakeholder);
      expect(fixture.componentInstance['email']()).toBe('jane.client@amalitech.com');
      expect(fixture.componentInstance['isEditMode']()).toBe(true);
    });
  });
});
