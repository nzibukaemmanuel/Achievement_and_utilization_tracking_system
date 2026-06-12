import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BonusCalculatorPageComponent } from './individual-monthly-score-page.component';
import { BonusCalculatorService } from '@core/services/bonus-calculator/bonus-calculator.service';
import { PiService } from '@core/services/pi/pi.service';
import { UserService } from '@core/services/user/user.service';
import { ToastService } from '@core/services/toast/toast.service';

describe('BonusCalculatorPageComponent', () => {
  const mockApollo = {
    query: vi.fn().mockReturnValue(of({ data: null })),
    mutate: vi.fn().mockReturnValue(of({ data: null })),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BonusCalculatorPageComponent],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: mockApollo },
        {
          provide: BonusCalculatorService,
          useValue: {
            scores: signal([]),
            loading: signal(false),
            computing: signal(false),
            meta: signal({ totalElements: 0, totalPages: 1, currentPage: 0 }),
            load: vi.fn(),
            compute: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: PiService,
          useValue: {
            piPeriods: signal([]),
            loading: signal(false),
            load: vi.fn(),
          },
        },
        {
          provide: UserService,
          useValue: { role: signal('STAFFING') },
        },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the Bonus Calculation heading', () => {
    const fixture = TestBed.createComponent(BonusCalculatorPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent?.trim()).toContain(
      'Bonus Calculation',
    );
  });
});
