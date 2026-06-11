import { toInitials } from './string.utils';

describe('toInitials', () => {
  it('returns initials for a two-word name', () => {
    expect(toInitials('John Doe')).toBe('JD');
  });

  it('uses only the first two words for a three-word name', () => {
    expect(toInitials('John Michael Doe')).toBe('JM');
  });

  it('returns first two uppercase characters for a single word', () => {
    expect(toInitials('Alex')).toBe('AL');
  });

  it('returns ? for null', () => {
    expect(toInitials(null)).toBe('?');
  });

  it('returns ? for undefined', () => {
    expect(toInitials(undefined)).toBe('?');
  });

  it('returns ? for an empty string', () => {
    expect(toInitials('')).toBe('?');
  });

  it('handles extra whitespace between words', () => {
    expect(toInitials('Jane   Smith')).toBe('JS');
  });

  it('uppercases lowercase initials', () => {
    expect(toInitials('alice bob')).toBe('AB');
  });

  it('returns a single character for a single-character name', () => {
    expect(toInitials('A')).toBe('A');
  });

  it('returns an empty string for a whitespace-only string', () => {
    expect(toInitials('   ')).toBe('');
  });
});
