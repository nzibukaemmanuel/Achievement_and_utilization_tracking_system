import { createDuplicateEmailValidator } from './email.validators';

describe('createDuplicateEmailValidator', () => {
  it('returns null when the email is not in the existing list', () => {
    const validate = createDuplicateEmailValidator(['alice@amalitech.com']);
    expect(validate('bob@amalitech.com')).toBeNull();
  });

  it('returns an error when the email is already in the list', () => {
    const validate = createDuplicateEmailValidator(['alice@amalitech.com']);
    expect(validate('alice@amalitech.com')).toBe('This user already has a role assigned.');
  });

  it('is case-insensitive', () => {
    const validate = createDuplicateEmailValidator(['Alice@Amalitech.com']);
    expect(validate('alice@amalitech.com')).toBe('This user already has a role assigned.');
  });

  it('trims the input before comparing', () => {
    const validate = createDuplicateEmailValidator(['alice@amalitech.com']);
    expect(validate('  alice@amalitech.com  ')).toBe('This user already has a role assigned.');
  });

  it('returns null when the existing list is empty', () => {
    const validate = createDuplicateEmailValidator([]);
    expect(validate('alice@amalitech.com')).toBeNull();
  });
});
