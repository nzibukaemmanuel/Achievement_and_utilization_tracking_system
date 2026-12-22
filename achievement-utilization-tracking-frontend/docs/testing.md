# Testing

How tests are written and run. The suite is unit and component level only; there are no end-to-end
tests.

## 1. Setup at a glance

| Item | Value |
|---|---|
| Runner | Vitest 4 through the Angular `@angular/build:unit-test` builder (`runner: vitest`) |
| DOM | jsdom |
| Globals | `describe`, `it`, `expect`, `vi` need no import (`tsconfig.spec.json` has `vitest/globals`) |
| Location | A `*.spec.ts` file next to the file it tests |
| Size | About 171 spec files |
| Reports | JUnit at `test-results/junit.xml`, coverage at `coverage/achievement-tracker/` |
| Config | The `test` target in `angular.json`. There is no separate Vitest config file. |

## 2. Running tests

```bash
yarn test                 # one run with coverage (what CI runs)
yarn test:watch           # watch mode
yarn ng test --watch=false --coverage=false --include='src/app/store/bonus-period.store.spec.ts'
yarn verify               # format, lint:fix, lint, tsc --noEmit, tests with coverage
```

`--include` takes one glob per flag; pass it more than once to run several files.

### Windows note

Start tests from **PowerShell** (or CMD). Running them from Git Bash can fail with "Vitest failed
to find the runner", because of path casing in that shell. The same command works from PowerShell.

## 3. What every spec must cover

From [`PROJECT-RULES.md`](../PROJECT-RULES.md): a component spec covers

- creation,
- input rendering (if the component has inputs),
- output or event emission (if the component has outputs).

Every store, service, guard, interceptor, directive and `core/data` file has a spec too, and new code
should follow suit.

## 4. Mocking Apollo

There is no Apollo testing module. Services are tested with a hand-written mock:

```ts
const mockApollo = { query: vi.fn().mockReturnValue(of({ data: { ... } })) };

TestBed.configureTestingModule({
  providers: [MyService, { provide: Apollo, useValue: mockApollo }],
});
```

Use `of(...)` for success and `throwError(() => new Error('...'))` for failure, and assert on the call:

```ts
expect(mockApollo.mutate).toHaveBeenCalledWith(
  expect.objectContaining({ variables: { id: 'sl-1', bonusEligible: false } }),
);
```

Reset between tests with `vi.clearAllMocks()` and `TestBed.resetTestingModule()`.
Example: `src/app/core/services/user/user.service.spec.ts`.

## 5. Testing stores and pages

- **Stores:** provide the store and mock the services it injects as plain objects of signals and
  `vi.fn()`s, so you can change a signal and check the computed result. Example:
  `src/app/store/bonus-period.store.spec.ts`.
- **Pages:** provide the page's store through `TestBed.overrideComponent(Page, { set: { providers: [...] } })`
  when you want to mock it, or provide the mocked services and use the real store. Provide
  `provideRouter([])` when the page uses the router. Example:
  `src/app/pages/bonus-period/bonus-period-list.component.spec.ts`.
- **Protected members:** specs reach them with bracket notation, for example
  `fixture.componentInstance['store']`.
- **Rendering:** call `fixture.detectChanges()` after changing signals, then query
  `fixture.nativeElement` or use `By.directive(...)` to reach child components.

## 6. Coverage

- Reporters: `lcov`, `html` and `text-summary`.
- Excluded from coverage: specs, `*.d.ts`, `main.ts`, `environments`, `graphql` and `config`.
  Because `config` is excluded, the Apollo client and its error link have no coverage.
- No coverage threshold is enforced in `angular.json`.
- SonarQube reads `coverage/achievement-tracker/lcov.info`.

## 7. Tips and known noise

- The test run prints many `Failed to create chart: can't acquire context from the given item`
  lines. They come from chart components under jsdom and do not mean a failure; check the final
  `Test Files` and `Tests` summary.
- There are no shared test utilities, so each spec builds its own mocks. One test-only types file
  exists: `src/app/core/types/configurations-page.test-types.ts`.
- Keep specs independent: create mocks in `beforeEach`, never share mutable fixtures across tests.
