import { MONTH_NAMES, MONTH_SHORT_NAMES, DAY_HEADERS } from './date.data';

describe('date.data', () => {
  describe('MONTH_NAMES', () => {
    it('has 12 entries', () => {
      expect(MONTH_NAMES).toHaveLength(12);
    });

    it('first month is January', () => {
      expect(MONTH_NAMES[0]).toBe('January');
    });

    it('last month is December', () => {
      expect(MONTH_NAMES[11]).toBe('December');
    });

    it('contains July', () => {
      expect(MONTH_NAMES).toContain('July');
    });

    it('all entries are non-empty strings', () => {
      for (const name of MONTH_NAMES) {
        expect(name.length).toBeGreaterThan(0);
      }
    });

    it('all entries are unique', () => {
      expect(new Set(MONTH_NAMES).size).toBe(MONTH_NAMES.length);
    });
  });

  describe('MONTH_SHORT_NAMES', () => {
    it('has 12 entries', () => {
      expect(MONTH_SHORT_NAMES).toHaveLength(12);
    });

    it('first short name is Jan', () => {
      expect(MONTH_SHORT_NAMES[0]).toBe('Jan');
    });

    it('last short name is Dec', () => {
      expect(MONTH_SHORT_NAMES[11]).toBe('Dec');
    });

    it('all short names are exactly 3 characters', () => {
      for (const name of MONTH_SHORT_NAMES) {
        expect(name).toHaveLength(3);
      }
    });

    it('short names align with full names by index', () => {
      for (let i = 0; i < 12; i++) {
        expect(MONTH_NAMES[i].startsWith(MONTH_SHORT_NAMES[i])).toBe(true);
      }
    });
  });

  describe('DAY_HEADERS', () => {
    it('has 7 entries', () => {
      expect(DAY_HEADERS).toHaveLength(7);
    });

    it('starts on Sunday', () => {
      expect(DAY_HEADERS[0]).toBe('Sun');
    });

    it('ends on Saturday', () => {
      expect(DAY_HEADERS[6]).toBe('Sat');
    });

    it('contains Mon and Fri', () => {
      expect(DAY_HEADERS).toContain('Mon');
      expect(DAY_HEADERS).toContain('Fri');
    });

    it('all headers are exactly 3 characters', () => {
      for (const day of DAY_HEADERS) {
        expect(day).toHaveLength(3);
      }
    });

    it('all entries are unique', () => {
      expect(new Set(DAY_HEADERS).size).toBe(DAY_HEADERS.length);
    });
  });
});
