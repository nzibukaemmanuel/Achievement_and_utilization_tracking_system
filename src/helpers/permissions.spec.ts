import {
  hasRole,
  getHomeRoute,
  ADMIN_ONLY,
  ADMIN_AND_DELIVERY_COACH,
  ADMIN_DELIVERY_COACH_AND_FINANCE,
  DELIVERY_COACH_ONLY,
  ADMIN_AND_STAFFING,
  ADMIN_DC_AND_STAFFING,
  ADMIN_STAFFING_AND_FINANCE,
  MANAGEMENT_ONLY,
  FINANCE_ONLY,
  STAKEHOLDER_ONLY,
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

  it('returns false when the role is an empty string', () => {
    expect(hasRole('', ['ADMIN', 'DELIVERY_COACH'])).toBe(false);
  });

  it('returns true when role matches the last element in the list', () => {
    expect(hasRole('STAFFING_TEAM', ['ADMIN', 'DELIVERY_COACH', 'STAFFING_TEAM'])).toBe(true);
  });

  it('returns false for a role that is a substring of an allowed role', () => {
    expect(hasRole('FINANCE', ['FINANCE_TEAM'])).toBe(false);
  });
});

describe('role constants', () => {
  it('ADMIN_ONLY contains only ADMIN', () => {
    expect(ADMIN_ONLY).toEqual(['ADMIN']);
  });

  it('ADMIN_ONLY has exactly one entry', () => {
    expect(ADMIN_ONLY).toHaveLength(1);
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

  it('DELIVERY_COACH_ONLY blocks STAFFING_TEAM and FINANCE', () => {
    expect(hasRole('STAFFING_TEAM', DELIVERY_COACH_ONLY)).toBe(false);
    expect(hasRole('FINANCE', DELIVERY_COACH_ONLY)).toBe(false);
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
    expect(hasRole('DELIVERY_COACH', ADMIN_AND_STAFFING)).toBe(false);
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

  it('ADMIN_DELIVERY_COACH_AND_FINANCE contains ADMIN, DELIVERY_COACH, and FINANCE', () => {
    expect(ADMIN_DELIVERY_COACH_AND_FINANCE).toContain('ADMIN');
    expect(ADMIN_DELIVERY_COACH_AND_FINANCE).toContain('DELIVERY_COACH');
    expect(ADMIN_DELIVERY_COACH_AND_FINANCE).toContain('FINANCE');
    expect(ADMIN_DELIVERY_COACH_AND_FINANCE).toHaveLength(3);
  });

  it('ADMIN_DELIVERY_COACH_AND_FINANCE blocks roles outside the list', () => {
    expect(hasRole('STAFFING_TEAM', ADMIN_DELIVERY_COACH_AND_FINANCE)).toBe(false);
    expect(hasRole('HR', ADMIN_DELIVERY_COACH_AND_FINANCE)).toBe(false);
  });

  it('FINANCE_ONLY contains only FINANCE', () => {
    expect(FINANCE_ONLY).toEqual(['FINANCE']);
    expect(FINANCE_ONLY).toHaveLength(1);
  });

  it('FINANCE_ONLY allows FINANCE', () => {
    expect(hasRole('FINANCE', FINANCE_ONLY)).toBe(true);
  });

  it('FINANCE_ONLY blocks all non-FINANCE roles', () => {
    expect(hasRole('ADMIN', FINANCE_ONLY)).toBe(false);
    expect(hasRole('DELIVERY_COACH', FINANCE_ONLY)).toBe(false);
    expect(hasRole('HR', FINANCE_ONLY)).toBe(false);
    expect(hasRole('STAFFING_TEAM', FINANCE_ONLY)).toBe(false);
  });

  it('ADMIN_STAFFING_AND_FINANCE allows ADMIN, STAFFING_TEAM, and FINANCE', () => {
    expect(hasRole('ADMIN', ADMIN_STAFFING_AND_FINANCE)).toBe(true);
    expect(hasRole('STAFFING_TEAM', ADMIN_STAFFING_AND_FINANCE)).toBe(true);
    expect(hasRole('FINANCE', ADMIN_STAFFING_AND_FINANCE)).toBe(true);
  });

  it('ADMIN_STAFFING_AND_FINANCE blocks DELIVERY_COACH and HR', () => {
    expect(hasRole('DELIVERY_COACH', ADMIN_STAFFING_AND_FINANCE)).toBe(false);
    expect(hasRole('HR', ADMIN_STAFFING_AND_FINANCE)).toBe(false);
  });

  it('ADMIN_STAFFING_AND_FINANCE has 3 members', () => {
    expect(ADMIN_STAFFING_AND_FINANCE).toHaveLength(3);
  });

  it('MANAGEMENT_ONLY includes all management roles', () => {
    expect(hasRole('ADMIN', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('DELIVERY_COACH', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('STAFFING_TEAM', MANAGEMENT_ONLY)).toBe(true);
    expect(hasRole('FINANCE', MANAGEMENT_ONLY)).toBe(true);
  });

  it('MANAGEMENT_ONLY blocks unknown roles', () => {
    expect(hasRole('UNKNOWN', MANAGEMENT_ONLY)).toBe(false);
    expect(hasRole('', MANAGEMENT_ONLY)).toBe(false);
  });

  it('MANAGEMENT_ONLY has 4 members', () => {
    expect(MANAGEMENT_ONLY).toHaveLength(4);
  });

  it('STAKEHOLDER_ONLY contains only STAKEHOLDER', () => {
    expect(STAKEHOLDER_ONLY).toEqual(['STAKEHOLDER']);
  });

  it('STAKEHOLDER_ONLY blocks management roles', () => {
    expect(hasRole('ADMIN', STAKEHOLDER_ONLY)).toBe(false);
    expect(hasRole('DELIVERY_COACH', STAKEHOLDER_ONLY)).toBe(false);
  });
});

describe('getHomeRoute', () => {
  it('returns /my-surveys for STAKEHOLDER', () => {
    expect(getHomeRoute('STAKEHOLDER')).toBe('/my-surveys');
  });

  it('returns /welcome for EMPLOYEE', () => {
    expect(getHomeRoute('EMPLOYEE')).toBe('/welcome');
  });

  it('returns /dashboard for every management role', () => {
    expect(getHomeRoute('ADMIN')).toBe('/dashboard');
    expect(getHomeRoute('DELIVERY_COACH')).toBe('/dashboard');
    expect(getHomeRoute('STAFFING_TEAM')).toBe('/dashboard');
    expect(getHomeRoute('FINANCE')).toBe('/dashboard');
  });

  it('falls back to /dashboard for an unknown or empty role', () => {
    expect(getHomeRoute('HR')).toBe('/dashboard');
    expect(getHomeRoute('')).toBe('/dashboard');
  });
});
