import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ArmServicesTabComponent } from './arm-services-tab.component';
import { ArmServicesService } from '@core/services/resources/arm-services.service';
import { ToastService } from '@core/services/toast/toast.service';

describe('ArmServicesTabComponent', () => {
  const setup = (services: unknown[]) => {
    const apollo = {
      query: vi.fn(() =>
        of({
          data: {
            armServices: {
              content: services,
              meta: { totalElements: services.length, totalPages: 1, currentPage: 0 },
            },
            piPeriods: { content: [] },
          },
        }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [ArmServicesTabComponent],
      providers: [
        ArmServicesService,
        { provide: Apollo, useValue: apollo },
        { provide: ToastService, useValue: { error: vi.fn(), success: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ArmServicesTabComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('loads and renders a row per service', async () => {
    const fixture = setup([
      {
        id: '1',
        serviceName: 'ALS Backend',
        project: { id: 'p', name: 'AUTS' },
        lastSyncedAt: null,
        dashboardUrl: null,
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('ALS Backend');
    expect(fixture.nativeElement.textContent).toContain('AUTS');
  });

  it('shows when the services were last synced', async () => {
    const fixture = setup([
      {
        id: '1',
        serviceName: 'ALS Backend',
        project: null,
        lastSyncedAt: '2026-11-01T10:00:00Z',
        dashboardUrl: null,
      },
    ]);
    await TestBed.inject(ArmServicesService).load();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Last synced: 1 Nov 2026');
  });

  it('hides the last synced label before the first sync', async () => {
    const fixture = setup([
      {
        id: '1',
        serviceName: 'ALS Backend',
        project: null,
        lastSyncedAt: null,
        dashboardUrl: null,
      },
    ]);
    await TestBed.inject(ArmServicesService).load();
    fixture.detectChanges();
    const shown = (fixture.nativeElement.textContent as string).includes('Last synced:');
    expect(shown).toBe(false);
  });

  it('shows the empty state when there are no services', async () => {
    const fixture = setup([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No services yet');
  });
});
