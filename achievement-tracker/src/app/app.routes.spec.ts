import { Routes } from '@angular/router';
import { routes } from './routes/app.routes';

const collectLoaders = (entries: Routes): (() => Promise<unknown>)[] =>
  entries.flatMap((route) => [
    ...(route.loadComponent ? [route.loadComponent as () => Promise<unknown>] : []),
    ...(route.children ? collectLoaders(route.children) : []),
  ]);

describe('app routes', () => {
  it('exposes a non-empty route table', () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  it('every lazy-loaded component resolves to a real class', async () => {
    const loaders = collectLoaders(routes);
    expect(loaders.length).toBeGreaterThan(0);

    const modules = await Promise.all(loaders.map((load) => load()));
    modules.forEach((mod) => expect(mod).toBeDefined());
  }, 30000);
});
