import { camelToTitle, toInitials, toTitleCase } from './string.utils';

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

describe('toTitleCase', () => {
  it('converts kebab-case to Title Case', () => {
    expect(toTitleCase('my-project-name')).toBe('My Project Name');
  });

  it('converts snake_case to Title Case', () => {
    expect(toTitleCase('my_project_name')).toBe('My Project Name');
  });

  it('converts camelCase to Title Case', () => {
    expect(toTitleCase('myProjectName')).toBe('My Project Name');
  });

  it('converts PascalCase to Title Case', () => {
    expect(toTitleCase('MyProjectName')).toBe('My Project Name');
  });

  it('lowercases words after the first character', () => {
    expect(toTitleCase('HELLO-WORLD')).toBe('Hello World');
  });

  it('handles mixed delimiters', () => {
    expect(toTitleCase('my-project_name')).toBe('My Project Name');
  });

  it('inserts a space between a letter and a digit', () => {
    expect(toTitleCase('version2Release')).toBe('Version 2 Release');
  });

  it('inserts a space between a digit and a letter', () => {
    expect(toTitleCase('v2release')).toBe('V 2 Release');
  });

  it('passes through an already-spaced string with correct casing', () => {
    expect(toTitleCase('hello world')).toBe('Hello World');
  });

  it('returns the input unchanged when the string is empty', () => {
    expect(toTitleCase('')).toBe('');
  });
});

describe('camelToTitle', () => {
  it('converts a simple camelCase key', () => {
    expect(camelToTitle('scoreCount')).toBe('Score Count');
  });

  it('uppercases the "id" acronym', () => {
    expect(camelToTitle('userId')).toBe('User ID');
  });

  it('uppercases the "pi" acronym', () => {
    expect(camelToTitle('piPeriodId')).toBe('PI Period ID');
  });

  it('uppercases the "url" acronym', () => {
    expect(camelToTitle('sonarUrl')).toBe('Sonar URL');
  });

  it('uppercases the "api" acronym', () => {
    expect(camelToTitle('apiKey')).toBe('API Key');
  });

  it('uppercases the "ui" acronym', () => {
    expect(camelToTitle('uiComponent')).toBe('UI Component');
  });

  it('handles a PascalCase key', () => {
    expect(camelToTitle('ProjectName')).toBe('Project Name');
  });

  it('inserts a space between a letter and a digit', () => {
    expect(camelToTitle('version2')).toBe('Version 2');
  });

  it('handles a single word key', () => {
    expect(camelToTitle('name')).toBe('Name');
  });
});
