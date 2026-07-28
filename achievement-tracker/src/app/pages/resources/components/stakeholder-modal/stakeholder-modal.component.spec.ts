import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StakeholderModalComponent } from './stakeholder-modal.component';
import type { Stakeholder } from '@core/types/stakeholder.types';

const stakeholder: Stakeholder = {
  id: 's-1',
  name: 'Jane Client',
  email: 'jane@client.com',
  title: 'Product Owner',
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
    it('requires a name', () => {
      const fixture = create();
      fixture.componentInstance['email'].set('valid@client.com');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('requires a valid email format', () => {
      const fixture = create();
      fixture.componentInstance['name'].set('Jane');
      fixture.componentInstance['email'].set('not-an-email');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('rejects an email flagged by the custom validator', () => {
      const fixture = create(null, () => 'Email already exists.');
      fixture.componentInstance['name'].set('Jane');
      fixture.componentInstance['email'].set('jane@client.com');
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('emits the trimmed form values on confirm', () => {
      const fixture = create();
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['name'].set('  Jane Client  ');
      fixture.componentInstance['email'].set('  jane@client.com  ');
      fixture.componentInstance['title'].set('  Product Owner  ');
      fixture.componentInstance['onConfirm']();
      expect(emitted).toEqual([
        { name: 'Jane Client', email: 'jane@client.com', title: 'Product Owner' },
      ]);
    });

    it('omits title when left blank', () => {
      const fixture = create();
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['name'].set('Jane Client');
      fixture.componentInstance['email'].set('jane@client.com');
      fixture.componentInstance['onConfirm']();
      expect(emitted).toEqual([
        { name: 'Jane Client', email: 'jane@client.com', title: undefined },
      ]);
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
    it('seeds fields from the existing stakeholder', () => {
      const fixture = create(stakeholder);
      expect(fixture.componentInstance['name']()).toBe('Jane Client');
      expect(fixture.componentInstance['email']()).toBe('jane@client.com');
      expect(fixture.componentInstance['title']()).toBe('Product Owner');
      expect(fixture.componentInstance['isEditMode']()).toBe(true);
    });
  });
});
