import {
  createDuplicateEmailValidator,
  validateEmailFormat,
  validateStakeholderEmailFormat,
} from './email.validators';

describe('createDuplicateEmailValidator', () => {
  it('returns null for an email not in the existing list', () => {
    const validate = createDuplicateEmailValidator(['alice@example.com']);
    expect(validate('bob@example.com')).toBeNull();
  });

  it('returns the error message for a duplicate email (exact match)', () => {
    const validate = createDuplicateEmailValidator(['alice@example.com']);
    expect(validate('alice@example.com')).toBe('Company email address already exists.');
  });

  it('matches case-insensitively', () => {
    const validate = createDuplicateEmailValidator(['Alice@Example.com']);
    expect(validate('alice@example.com')).toBe('Company email address already exists.');
  });

  it('returns null when existing list is empty', () => {
    const validate = createDuplicateEmailValidator([]);
    expect(validate('anyone@example.com')).toBeNull();
  });
});

describe('validateEmailFormat', () => {
  it('returns an error for an empty value', () => {
    expect(validateEmailFormat('')).toBe('Email is required.');
  });

  it('returns an error for whitespace only', () => {
    expect(validateEmailFormat('   ')).toBe('Email is required.');
  });

  it('returns an error for a malformed email', () => {
    expect(validateEmailFormat('not-an-email')).toBe('Enter a valid email address.');
  });

  it('returns null for a valid email', () => {
    expect(validateEmailFormat('stakeholder@client.com')).toBeNull();
  });

  it('returns null for an email with a dotted local part', () => {
    expect(validateEmailFormat('john.doe@client.com')).toBeNull();
  });

  it('returns null for an email with a multi-label domain', () => {
    expect(validateEmailFormat('stakeholder@sub.client.co.uk')).toBeNull();
  });

  it('returns an error for a domain missing a top-level label', () => {
    expect(validateEmailFormat('stakeholder@client')).toBe('Enter a valid email address.');
  });
});

describe('validateStakeholderEmailFormat', () => {
  it('returns an error for an empty value', () => {
    expect(validateStakeholderEmailFormat('')).toBe('Email is required.');
  });

  it('returns an error for whitespace only', () => {
    expect(validateStakeholderEmailFormat('   ')).toBe('Email is required.');
  });

  it('returns null for a valid firstname.lastname@amalitech.com email', () => {
    expect(validateStakeholderEmailFormat('jane.doe@amalitech.com')).toBeNull();
  });

  it('returns an error for an email outside the company domain', () => {
    expect(validateStakeholderEmailFormat('jane.doe@client.com')).toBe(
      'Email must follow the format firstname.lastname@amalitech.com',
    );
  });

  it('returns an error for an email missing the firstname.lastname shape', () => {
    expect(validateStakeholderEmailFormat('janedoe@amalitech.com')).toBe(
      'Email must follow the format firstname.lastname@amalitech.com',
    );
  });

  it('returns an error for a malformed email', () => {
    expect(validateStakeholderEmailFormat('not-an-email')).toBe(
      'Email must follow the format firstname.lastname@amalitech.com',
    );
  });
});
