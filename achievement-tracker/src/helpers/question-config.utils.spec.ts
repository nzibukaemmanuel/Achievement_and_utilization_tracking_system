import { parseChoiceConfig, parseMatrixConfig, parseNpsConfig } from './question-config.utils';

describe('parseChoiceConfig', () => {
  it('returns an empty options list when config is null', () => {
    expect(parseChoiceConfig(null)).toEqual({ options: [] });
  });

  it('returns an empty options list when config is malformed JSON', () => {
    expect(parseChoiceConfig('{not json')).toEqual({ options: [] });
  });

  it('parses the options list from valid config', () => {
    expect(parseChoiceConfig('{"options":["Yes","No"]}')).toEqual({ options: ['Yes', 'No'] });
  });
});

describe('parseMatrixConfig', () => {
  it('returns empty rows and columns when config is null', () => {
    expect(parseMatrixConfig(null)).toEqual({ rows: [], columns: [] });
  });

  it('parses rows and columns from valid config', () => {
    expect(parseMatrixConfig('{"rows":["Communication"],"columns":["Poor","Good"]}')).toEqual({
      rows: ['Communication'],
      columns: ['Poor', 'Good'],
    });
  });
});

describe('parseNpsConfig', () => {
  it('defaults to a 0-10 scale when config is null', () => {
    expect(parseNpsConfig(null)).toEqual({ min: 0, max: 10 });
  });

  it('parses a custom scale and labels from valid config', () => {
    expect(
      parseNpsConfig('{"min":1,"max":5,"minLabel":"Not likely","maxLabel":"Very likely"}'),
    ).toEqual({ min: 1, max: 5, minLabel: 'Not likely', maxLabel: 'Very likely' });
  });
});
