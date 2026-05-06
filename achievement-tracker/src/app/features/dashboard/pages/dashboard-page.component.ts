import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'auts-dashboard-page',
  template: `
    <main class="flex min-h-screen items-center justify-center bg-white">
      <div class="text-center">
        <h1 class="font-inter text-2xl font-semibold text-brandDarkBlue-800">
          Welcome to AUTS
        </h1>
        <p class="mt-2 font-inter text-base text-brandDarkBlue">
          Your dashboard is on the way. Check back soon for achievements and utilization insights.
        </p>
      </div>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {}
