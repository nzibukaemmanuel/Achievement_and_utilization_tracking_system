import { DEFAULT_COLUMNS, SEED_FRAMEWORKS, createObjectiveScoreRow } from './project.data';

describe('project.data', () => {
  describe('DEFAULT_COLUMNS', () => {
    it('has 5 columns', () => {
      expect(DEFAULT_COLUMNS).toHaveLength(5);
    });

    it('first column is Delivery and visible', () => {
      expect(DEFAULT_COLUMNS[0]).toEqual({ id: 'delivery', name: 'Delivery', visible: true });
    });

    it('risk column is not visible by default', () => {
      const risk = DEFAULT_COLUMNS.find((c) => c.id === 'risk');
      expect(risk?.visible).toBe(false);
    });

    it('customer column is not visible by default', () => {
      const customer = DEFAULT_COLUMNS.find((c) => c.id === 'customer');
      expect(customer?.visible).toBe(false);
    });

    it('delivery, quality, and governance are visible by default', () => {
      const visible = DEFAULT_COLUMNS.filter((c) => c.visible).map((c) => c.id);
      expect(visible).toContain('delivery');
      expect(visible).toContain('quality');
      expect(visible).toContain('governance');
    });

    it('every column has a non-empty id and name', () => {
      for (const col of DEFAULT_COLUMNS) {
        expect(col.id.length).toBeGreaterThan(0);
        expect(col.name.length).toBeGreaterThan(0);
      }
    });
  });

  describe('SEED_FRAMEWORKS', () => {
    it('has 2 frameworks', () => {
      expect(SEED_FRAMEWORKS).toHaveLength(2);
    });

    it('first framework is Platform Delivery', () => {
      expect(SEED_FRAMEWORKS[0].name).toBe('Platform Delivery');
    });

    it('second framework is Client Delivery', () => {
      expect(SEED_FRAMEWORKS[1].name).toBe('Client Delivery');
    });

    it('every framework has a unique id', () => {
      const ids = SEED_FRAMEWORKS.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('every framework has a weights object', () => {
      for (const f of SEED_FRAMEWORKS) {
        expect(f.weights).toBeDefined();
        expect(typeof f.weights).toBe('object');
      }
    });
  });

  describe('createObjectiveScoreRow', () => {
    it('creates a row with the given id', () => {
      const row = createObjectiveScoreRow('abc-123');
      expect(row.id).toBe('abc-123');
    });

    it('creates a row with empty string fields', () => {
      const row = createObjectiveScoreRow('x');
      expect(row.objective).toBe('');
      expect(row.objectiveScore).toBe('');
      expect(row.businessValue).toBe('');
    });

    it('creates a new object on each call', () => {
      const row1 = createObjectiveScoreRow('1');
      const row2 = createObjectiveScoreRow('2');
      expect(row1).not.toBe(row2);
    });

    it('preserves different ids for different calls', () => {
      expect(createObjectiveScoreRow('a').id).toBe('a');
      expect(createObjectiveScoreRow('b').id).toBe('b');
    });
  });
});
