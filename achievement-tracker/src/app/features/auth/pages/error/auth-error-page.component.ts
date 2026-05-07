import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'auts-auth-error-page',
  imports: [RouterLink],
  template: `
    <main class="flex min-h-screen items-center justify-center bg-white">
      <div class="text-center">
        <h1 class="font-inter text-2xl font-semibold text-brandDarkBlue-800">Something went wrong</h1>
        <p class="mt-2 font-inter text-base text-brandDarkBlue">
          Unable to load the page. Please try again later.
        </p>
        <a
          routerLink="/"
          class="mt-4 inline-block font-inter text-sm text-brandOrange-700 underline"
        >
          Return to home
        </a>
      </div>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthErrorPageComponent {}
