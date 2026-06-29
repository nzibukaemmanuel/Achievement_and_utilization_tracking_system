import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { ThemeService } from './theme.service';

const localStorageStore: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => localStorageStore[k] ?? null,
  setItem: (k: string, v: string) => {
    localStorageStore[k] = v;
  },
  removeItem: (k: string) => {
    delete localStorageStore[k];
  },
  clear: () => {
    Object.keys(localStorageStore).forEach((k) => delete localStorageStore[k]);
  },
};

const setupMatchMediaMock = (prefersDark = false) => {
  const listeners: ((e: { matches: boolean }) => void)[] = [];
  const mq = {
    matches: prefersDark,
    addEventListener: vi.fn((_: string, cb: (e: { matches: boolean }) => void) =>
      listeners.push(cb),
    ),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mq));
  return { mq, triggerChange: (matches: boolean) => listeners.forEach((cb) => cb({ matches })) };
};

describe('ThemeService', () => {
  let service: ThemeService;
  let htmlEl: HTMLElement;

  beforeEach(() => {
    vi.stubGlobal('localStorage', localStorageMock);
  });

  const create = (prefersDark = false) => {
    const { mq, triggerChange } = setupMatchMediaMock(prefersDark);
    TestBed.configureTestingModule({ providers: [ThemeService] });
    service = TestBed.inject(ThemeService);
    htmlEl = TestBed.inject(DOCUMENT).documentElement;
    return { mq, triggerChange };
  };

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('defaults to "system" preference when localStorage is empty', () => {
    create();
    expect(service.preference()).toBe('system');
  });

  it('reads stored preference from localStorage', () => {
    localStorage.setItem('auts-theme', 'dark');
    create();
    expect(service.preference()).toBe('dark');
  });

  it('reads "light" preference from localStorage', () => {
    localStorage.setItem('auts-theme', 'light');
    create();
    expect(service.preference()).toBe('light');
  });

  it('falls back to "system" for unrecognised stored value', () => {
    localStorage.setItem('auts-theme', 'invalid');
    create();
    expect(service.preference()).toBe('system');
  });

  describe('isDark computed', () => {
    it('resolves to false when preference is "light"', () => {
      create();
      service.setPreference('light');
      expect(service.isDark()).toBe(false);
    });

    it('resolves to true when preference is "dark"', () => {
      create();
      service.setPreference('dark');
      expect(service.isDark()).toBe(true);
    });

    it('resolves from system media query when preference is "system" (light OS)', () => {
      create(false);
      service.setPreference('system');
      expect(service.isDark()).toBe(false);
    });

    it('resolves from system media query when preference is "system" (dark OS)', () => {
      create(true);
      service.setPreference('system');
      expect(service.isDark()).toBe(true);
    });
  });

  describe('setPreference', () => {
    it('updates the preference signal', () => {
      create();
      service.setPreference('dark');
      expect(service.preference()).toBe('dark');
    });

    it('persists to localStorage', () => {
      create();
      service.setPreference('dark');
      expect(localStorage.getItem('auts-theme')).toBe('dark');
    });

    it('applies "dark" class to documentElement', () => {
      create();
      service.setPreference('dark');
      TestBed.tick();
      expect(htmlEl.classList.contains('dark')).toBe(true);
    });

    it('removes "dark" class when switching to light', () => {
      create();
      service.setPreference('dark');
      TestBed.tick();
      service.setPreference('light');
      TestBed.tick();
      expect(htmlEl.classList.contains('dark')).toBe(false);
    });
  });

  describe('cycle()', () => {
    it('switches from light to dark', () => {
      create();
      service.setPreference('light');
      service.cycle();
      expect(service.preference()).toBe('dark');
    });

    it('switches from dark to light', () => {
      create();
      service.setPreference('dark');
      service.cycle();
      expect(service.preference()).toBe('light');
    });
  });

  describe('OS preference change', () => {
    it('updates isDark when OS changes to dark while on system preference', () => {
      const { triggerChange } = create(false);
      service.setPreference('system');
      expect(service.isDark()).toBe(false);
      triggerChange(true);
      expect(service.isDark()).toBe(true);
    });
  });
});
