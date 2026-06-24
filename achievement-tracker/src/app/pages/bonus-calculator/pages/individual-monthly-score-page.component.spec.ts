import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { BonusCalculatorPageComponent } from './individual-monthly-score-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { PiService } from '@core/services/pi/pi.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@core/services/user/user.service';

const mockApollo = {
  query: vi.fn().mockReturnValue(of({})),
  mutate: vi.fn().mockReturnValue(of({})),
};
const mockToast = { success: vi.fn(), error: vi.fn() };
const mockPiService = {
  load: vi.fn().mockResolvedValue(undefined),
  loadJustEndedPi: vi.fn().mockResolvedValue(null),
  piPeriods: vi.fn(() => []),
};
const mockBonusService = {
  load: vi.fn().mockResolvedValue(undefined),
  compute: vi.fn().mockResolvedValue(undefined),
  scores: vi.fn(() => []),
  meta: vi.fn(() => ({ totalPages: 0, totalElements: 0 })),
  loading: vi.fn(() => false),
  computing: vi.fn(() => false),
  lastComputedAt: vi.fn(() => null),
};
const mockUserService = { role: vi.fn(() => null) };

describe('BonusCalculatorPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BonusCalculatorPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        { provide: ToastService, useValue: mockToast },
        { provide: PiService, useValue: mockPiService },
        { provide: BonusCalculatorService, useValue: mockBonusService },
        { provide: UserService, useValue: mockUserService },
      ],
    });
  });

  it('renders the page heading', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Bonus Calculation');
  });
});
