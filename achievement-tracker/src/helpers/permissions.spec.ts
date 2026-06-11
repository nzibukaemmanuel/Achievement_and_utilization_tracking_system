import {
  hasRole,
  ADMIN_ONLY,
  ADMIN_AND_DELIVERY_COACH,
  DELIVERY_COACH_ONLY,
  ADMIN_AND_STAFFING,
  ADMIN_DC_AND_STAFFING,
  MANAGEMENT_ONLY,
} from './permissions';

describe('hasRole', () => {
  it('returns true when role is in the allowed list', () => {
    expect(hasRole('ADMIN', ['ADMIN', 'DELIVERY_COACH'])).toBe(true);
  });

  it('returns false when role is not in the allowed list', () => {
    expect(hasRole('HR', ['ADMIN', 'DELIVERY_COACH'])).toBe(false);
  });

  it('returns false for an empty allowed list', () => {
    expect(hasRole('ADMIN', [])).toBe(false);
  });

  it('is case-sensitive', () => {
    expect(hasRole('admin', ['ADMIN'])).toBe(false);
  });

  it('returns true for a single-item list match', () => {
    expect(hasRole('ADMIN', ['ADMIN'])).toBe(true);
  });
});

describe('role constants', () => {
  it('ADMIN_ONLY contains only ADMIN', () => {
    expect(ADMIN_ONLY).toEqual(['ADMIN']);
  });

  it('ADMIN_AND_DELIVERY_COACH contains ADMIN and DELIVERY_COACH', () => {
    expect(ADMIN_AND_DELIVERY_COACH).toContain('ADMIN');
    expect(ADMIN_AND_DELIVERY_COACH).toContain('DELIVERY_COACH');
    expect(ADMIN_AND_DELIVERY_COACH).toHaveLength(2);
  });

  it('DELIVERY_COACH_ONLY allows ADMIN and DELIVERY_COACH', () => {
    expect(hasRole('DELIVERY_COACH', DELIVERY_COACH_ONLY)).toBe(true);
    expect(hasRole('ADMIN', DELIVERY_COACH_ONLY)).toBe(true);
    expect(hasRole('HR', DELIVERY_COACH_ONLY)).toBe(false);
  });

  it('ADMIN_AND_STAFFING contains ADMIN and STAFFING_TEAM', () => {
    expect(ADMIN_AND_STAFFING).toContain('ADMIN');
    expect(ADMIN_AND_STAFFING).toContain('STAFFING_TEAM');
    expect(ADMIN_AND_STAFFING).toHaveLength(2);
  });

  it('ADMIN_AND_STAFFING allows ADMIN and STAFFING_TEAM but not others', () => {
    expect(hasRole('ADMIN', ADMIN_AND_STAFFING)).toBe(true);
    expect(hasRole('STAFFING_TEAM', ADMIN_AND_STAFFING)).toBe(true);
    expect(hasRole('HR', ADMIN_AND_STAFFING)).toBe(false);
  });

  it('ADMIN_DC_AND_STAFFING contains ADMIN, DELIVERY_COACH, and STAFFING_TEAM', () => {
    expect(ADMIN_DC_AND_STAFFING).toContain('ADMIN');
    expect(ADMIN_DC_AND_STAFFING).toContain('DELIVERY_COACH');
    expect(ADMIN_DC_AND_STAFFING).toContain('STAFFING_TEAM');
    expect(ADMIN_DC_AND_STAFFING).toHaveLength(3);
  });

  it('ADMIN_DC_AND_STAFFING blocks roles outside the list', () => {
    expect(hasRole('HR', ADMIN_DC_AND_STAFFING)).toBe(false);
    expect(hasRole('FINANCE', ADMIN_DC_AND_STAFFING)).toBe(false);
  });

  it('MANAGEMENT_ONLY includes all management roles', () => {
    expect(hasRole('ADMIN', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('DELIVERY_COACH', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('STAFFING_TEAM', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('HR', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('FINANCE', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('UNKNOWN', MANAGEMENT_ONLY)).toBe(false);
  });
});
