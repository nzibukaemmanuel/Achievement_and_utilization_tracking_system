import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { PiService } from '@core/services/pi/pi.service';
import { ScoringFrameworksService } from '@core/services/configurations/scoring-frameworks.service';
import type { PiDetailState, PiDetailTab } from '@core/types/store.types';

const shortMonth = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { month: 'short' });
};

export const PiDetailStore = signalStore(
  withState<PiDetailState>({
    piId: null,
    activeTab: 'overview',
    projects: [],
    projectScores: [
      {
        id: 'ps-1',
        projectName: 'AUTS',
        scores: {
          'PI Objectives': 15,
          'Operational Stability': 15,
          'Stakeholder Satisfaction': 15,
          SonarQube: 20,
          'Security Rating': 10,
          'AI Usage': 20,
          'Target Achievement': 80,
        },
      },
      {
        id: 'ps-2',
        projectName: 'Hilfe',
        scores: {
          'PI Objectives': 15,
          'Operational Stability': null,
          'Stakeholder Satisfaction': 15,
          SonarQube: 20,
          'Security Rating': 15,
          'AI Usage': 10,
          'Target Achievement': 100,
        },
      },
      {
        id: 'ps-3',
        projectName: 'Amaliblog',
        scores: {
          'PI Objectives': 20,
          'Operational Stability': 20,
          'Stakeholder Satisfaction': null,
          SonarQube: 15,
          'Security Rating': 15,
          'AI Usage': 10,
          'Target Achievement': 100,
        },
      },
      {
        id: 'ps-4',
        projectName: 'Dodokpo',
        scores: {
          'PI Objectives': 20,
          'Operational Stability': 20,
          'Stakeholder Satisfaction': 10,
          SonarQube: 10,
          'Security Rating': 15,
          'AI Usage': 15,
          'Target Achievement': 100,
        },
      },
    ],
    visibleMetricColumns: [],
  }),
  withComputed((store) => {
    const piService = inject(PiService);
    const frameworksService = inject(ScoringFrameworksService);

    const pi = computed(() => {
      const id = store.piId();
      return id ? (piService.piPeriods().find((p) => p.id === id) ?? null) : null;
    });

    const piPeriod = computed(() => {
      const p = pi();
      if (!p) return '—';
      const start = shortMonth(p.startDate);
      if (!p.endDate) return start;
      return `${start} - ${shortMonth(p.endDate)}`;
    });

    const DUMMY_FRAMEWORK = {
      id: 'dummy',
      name: 'Default Framework',
      status: 'Active' as const,
      createdAt: '',
      createdBy: '',
      weights: {
        'PI Objectives': 15,
        'Operational Stability': 15,
        'Stakeholder Satisfaction': 15,
        SonarQube: 20,
        'Security Rating': 10,
        'AI Usage': 20,
        'Target Achievement': 5,
      },
    };

    const framework = computed(
      () => frameworksService.frameworks().find((f) => f.status === 'Active') ?? DUMMY_FRAMEWORK,
    );

    const metricsWithWeights = computed(() => {
      const fw = framework();
      if (!fw) return [] as Array<{ id: string; name: string; weight: number }>;
      return Object.entries(fw.weights).map(([name, weight]) => ({ id: name, name, weight }));
    });

    const totalWeight = computed(() => metricsWithWeights().reduce((sum, m) => sum + m.weight, 0));

    return {
      pi,
      piPeriod,
      loading: computed(() => piService.loading()),
      framework,
      metricsWithWeights,
      totalWeight,
    };
  }),
  withMethods((store) => ({
    load(id: string): void {
      patchState(store, { piId: id });
    },
    setTab(tab: PiDetailTab): void {
      patchState(store, { activeTab: tab });
    },
    updateProjectBonusEligible(id: string, bonusEligible: string): void {
      patchState(store, (state) => ({
        projects: state.projects.map((p) => (p.id === id ? { ...p, bonusEligible } : p)),
      }));
    },
    removeProject(id: string): void {
      patchState(store, (state) => ({
        projects: state.projects.filter((p) => p.id !== id),
      }));
    },
    setVisibleColumns(columns: string[]): void {
      patchState(store, { visibleMetricColumns: columns });
    },
  })),
);
