import { describe, it, expect } from 'vitest';
import {
  normalizePiCode,
  validatePiCodeFormat,
  createDuplicatePiCodeValidator,
} from '@helpers/pi-code.validators';

describe('pi-code.validators', () => {
  describe('normalizePiCode', () => {
    it('uppercases a lowercase code', () => {
      expect(normalizePiCode('pi-26.2')).toBe('PI-26.2');
    });

    it('trims leading and trailing whitespace', () => {
      expect(normalizePiCode('  PI-26.2  ')).toBe('PI-26.2');
    });

    it('removes internal whitespace', () => {
      expect(normalizePiCode('PI- 26 . 2')).toBe('PI-26.2');
    });
  });

  describe('validatePiCodeFormat', () => {
    it.each(['PI-26.2', 'PI-26.3', 'PI-27.1', 'PI-27.2', 'PI-99.10'])(
      'accepts valid format %s',
      (code) => {
        expect(validatePiCodeFormat(code)).toBeNull();
      },
    );

    it('accepts a lowercase entry that normalizes to a valid format', () => {
      expect(validatePiCodeFormat('pi-26.2')).toBeNull();
    });

    it('requires a value', () => {
      expect(validatePiCodeFormat('')).toBe('PI period code is required.');
    });

    it.each(['PI-26', '26.2', 'PI26.2', 'PI-26-2', 'PI-100.1', 'PI-6.2'])(
      'rejects invalid format %s',
      (code) => {
        expect(validatePiCodeFormat(code)).toBe(
          'PI period code must follow the format PI-YY.N (e.g. PI-26.1)',
        );
      },
    );
  });

  describe('createDuplicatePiCodeValidator', () => {
    it('rejects a code that already exists, case-insensitively', () => {
      const validator = createDuplicatePiCodeValidator(['PI-26.1', 'PI-26.2']);
      expect(validator('pi-26.1')).toBe("PI period with code 'PI-26.1' already exists");
    });

    it('allows a code that does not exist', () => {
      const validator = createDuplicatePiCodeValidator(['PI-26.1', 'PI-26.2']);
      expect(validator('PI-26.3')).toBeNull();
    });

    it('excludes the given code from the duplicate check, for editing in place', () => {
      const validator = createDuplicatePiCodeValidator(['PI-26.1', 'PI-26.2'], 'PI-26.1');
      expect(validator('PI-26.1')).toBeNull();
      expect(validator('PI-26.2')).toBe("PI period with code 'PI-26.2' already exists");
    });
  });
});
