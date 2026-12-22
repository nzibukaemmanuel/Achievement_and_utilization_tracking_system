import { TestBed } from '@angular/core/testing';
import type { BonusEligibility } from '@core/types/bonus-eligibility.types';
import { EligibilityBadgeComponent } from './eligibility-badge.component';

describe('EligibilityBadgeComponent', () => {
  const create = (status?: BonusEligibility | null) => {
    const fixture = TestBed.configureTestingModule({
      imports: [EligibilityBadgeComponent],
    }).createComponent(EligibilityBadgeComponent);

    if (status !== undefined) fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
  };

  const badge = (fixture: ReturnType<typeof create>): HTMLElement =>
    fixture.nativeElement.querySelector('[data-testid="eligibility-badge"]');

  it('creates', () => {
    expect(create().componentInstance).toBeTruthy();
  });

  it('renders Client Billable for CLIENT_BILLABLE', () => {
    const el = badge(create('CLIENT_BILLABLE'));
    expect(el.textContent?.trim()).toBe('Client Billable');
    expect(el.className).toContain('bg-brandSuccess-50');
  });

  it('renders Client Non-Billable for CLIENT_NON_BILLABLE', () => {
    const el = badge(create('CLIENT_NON_BILLABLE'));
    expect(el.textContent?.trim()).toBe('Client Non-Billable');
    expect(el.className).toContain('bg-lightBlue-50');
  });

  it('gives each status different styling', () => {
    const billable = badge(create('CLIENT_BILLABLE')).className;
    TestBed.resetTestingModule();
    const nonBillable = badge(create('CLIENT_NON_BILLABLE')).className;
    expect(billable).not.toBe(nonBillable);
  });

  it('renders the Not Set fallback when the status is null', () => {
    const el = badge(create(null));
    expect(el.textContent?.trim()).toBe('Not Set');
    expect(el.className).toContain('bg-brandGray-50');
  });

  it('renders the Not Set fallback when no status is provided', () => {
    expect(badge(create()).textContent?.trim()).toBe('Not Set');
  });

  it('updates when the status input changes', () => {
    const fixture = create('CLIENT_BILLABLE');
    fixture.componentRef.setInput('status', 'CLIENT_NON_BILLABLE');
    fixture.detectChanges();
    expect(badge(fixture).textContent?.trim()).toBe('Client Non-Billable');
  });
});
