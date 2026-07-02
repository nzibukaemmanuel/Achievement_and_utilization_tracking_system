import { vi } from 'vitest';

// Prevent exceljs / jspdf / file-saver from loading into the shared module registry
// when testing lazy-loaded components. Because Angular's Vitest runner uses isolate:false,
// importing DashboardPageComponent during routes validation would resolve those heavy libraries
// before the export-service spec can mock them.
vi.mock('@core/services/bonus-expenditure/bonus-expenditure-export.service', () => ({
  BonusExpenditureExportService: class BonusExpenditureExportService {},
}));
vi.mock('@core/services/utilization-bonus/utilization-bonus-export.service', () => ({
  UtilizationBonusExportService: class UtilizationBonusExportService {},
}));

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
