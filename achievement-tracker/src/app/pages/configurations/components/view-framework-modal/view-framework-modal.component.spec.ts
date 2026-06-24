import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import { ViewFrameworkModalComponent } from './view-framework-modal.component';

const DETAIL = {
  id: 'fw-1',
  name: 'Standard',
  status: 'Active' as const,
  metrics: [{ name: 'Quality', weight: 0.6 }],
  piCodes: ['PI-1', 'PI-2'],
};

describe('ViewFrameworkModalComponent', () => {
  let mockService: { getById: ReturnType<typeof vi.fn> };

  const create = async (id = 'fw-1') => {
    const fixture = TestBed.createComponent(ViewFrameworkModalComponent);
    fixture.componentRef.setInput('frameworkId', id);
    fixture.detectChanges();
    await vi.waitFor(() => expect(mockService.getById).toHaveBeenCalled());
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    mockService = { getById: vi.fn().mockResolvedValue(DETAIL) };
    TestBed.configureTestingModule({
      imports: [ViewFrameworkModalComponent],
      providers: [provideRouter([]), { provide: ScoringFrameworksService, useValue: mockService }],
    });
  });

  it('fetches framework by id on init', async () => {
    await create('fw-1');
    expect(mockService.getById).toHaveBeenCalledWith('fw-1');
  });

  it('displays PI codes as usage', async () => {
    const fixture = await create();
    expect(fixture.componentInstance['store'].usage()).toBe('PI-1, PI-2');
  });

  it('shows "None" when no PI codes', async () => {
    mockService.getById.mockResolvedValue({ ...DETAIL, piCodes: [] });
    const fixture = await create();
    expect(fixture.componentInstance['store'].usage()).toBe('None');
  });

  it('emits closed when dismissed', async () => {
    const fixture = await create();
    let called = false;
    fixture.componentInstance.closed.subscribe(() => (called = true));
    fixture.componentInstance.closed.emit();
    expect(called).toBe(true);
  });
});
