import {
  MANDATORY_METRIC_NAMES,
  isMandatoryMetric,
  suggestKnownMetricName,
  validateFrameworkForActivation,
} from './framework.validators';

describe('suggestKnownMetricName', () => {
  it('flags "Operational Stability" as a misspelling of "Operation Stability"', () => {
    expect(suggestKnownMetricName('Operational Stability')).toBe('Operation Stability');
  });

  it.each(['Operation Stability', 'operation stability', 'Stakeholder Satisfaction', 'Quality'])(
    'returns null for %s',
    (name) => expect(suggestKnownMetricName(name)).toBeNull(),
  );

  it('returns null for an empty name', () => {
    expect(suggestKnownMetricName('  ')).toBeNull();
  });
});

const PI = 'PI Objectives';
const STAKEHOLDERS = 'Stakeholders Satisfaction';

const metric = (name: string, weight: number) => ({ name, weight });

describe('isMandatoryMetric', () => {
  it.each([
    'PI Objectives',
    'PI Objective',
    'pi objectives',
    '  Stakeholders Satisfaction ',
    'Stakeholder satisfaction',
    'STAKEHOLDER SATISFACTION',
  ])('recognises %s', (name) => expect(isMandatoryMetric(name)).toBe(true));

  it.each(['Quality', 'Operational Stability', 'Satisfaction', 'PI', ''])(
    'does not recognise %s',
    (name) => expect(isMandatoryMetric(name)).toBe(false),
  );
});

describe('validateFrameworkForActivation', () => {
  it('lists PI Objectives and Stakeholders Satisfaction as the mandatory metrics', () => {
    expect([...MANDATORY_METRIC_NAMES]).toEqual([PI, STAKEHOLDERS]);
  });

  it('accepts a framework with both mandatory metrics whose weights sum to 1', () => {
    expect(
      validateFrameworkForActivation([
        metric(PI, 0.4),
        metric(STAKEHOLDERS, 0.3),
        metric('Quality', 0.3),
      ]),
    ).toBeNull();
  });

  it('accepts a framework made of only the two mandatory metrics', () => {
    expect(validateFrameworkForActivation([metric(PI, 0.5), metric(STAKEHOLDERS, 0.5)])).toBeNull();
  });

  it('matches the mandatory metrics ignoring case and surrounding spaces', () => {
    expect(
      validateFrameworkForActivation([
        metric('  pi objectives ', 0.5),
        metric('STAKEHOLDERS SATISFACTION', 0.5),
      ]),
    ).toBeNull();
  });

  it('accepts the singular spellings of the mandatory metrics', () => {
    expect(
      validateFrameworkForActivation([
        metric('PI Objective', 0.5),
        metric('Stakeholder Satisfaction', 0.5),
      ]),
    ).toBeNull();
    expect(
      validateFrameworkForActivation([
        metric('PI objectives', 0.5),
        metric('Stakeholder satisfaction', 0.5),
      ]),
    ).toBeNull();
  });

  it('still reports a mandatory metric that is truly missing, whatever the other names are', () => {
    expect(
      validateFrameworkForActivation([
        metric('Stakeholder satisfaction', 0.5),
        metric('Operational stability', 0.5),
      ]),
    ).toBe(
      'A framework must include the mandatory metrics to be activated — missing: PI Objectives.',
    );
  });

  it('does not mistake a similar metric for a mandatory one', () => {
    expect(
      validateFrameworkForActivation([
        metric('PI Objectives Extra', 0.5),
        metric('Satisfaction', 0.5),
      ]),
    ).toContain('missing: PI Objectives, Stakeholders Satisfaction');
  });

  it('tolerates floating point drift when weights add up to 1', () => {
    expect(
      validateFrameworkForActivation([
        metric(PI, 0.1),
        metric(STAKEHOLDERS, 0.2),
        metric('A', 0.3),
        metric('B', 0.4),
      ]),
    ).toBeNull();
  });

  it('rejects a framework with no metrics', () => {
    expect(validateFrameworkForActivation([])).toBe(
      'This framework has no metrics, so it cannot be activated.',
    );
  });

  it('rejects a framework missing PI Objectives', () => {
    expect(
      validateFrameworkForActivation([metric(STAKEHOLDERS, 0.5), metric('Quality', 0.5)]),
    ).toBe(
      'A framework must include the mandatory metrics to be activated — missing: PI Objectives.',
    );
  });

  it('rejects a framework missing Stakeholders Satisfaction', () => {
    expect(validateFrameworkForActivation([metric(PI, 0.5), metric('Quality', 0.5)])).toBe(
      'A framework must include the mandatory metrics to be activated — missing: Stakeholders Satisfaction.',
    );
  });

  it('lists both when neither mandatory metric is present', () => {
    expect(validateFrameworkForActivation([metric('Quality', 1)])).toBe(
      'A framework must include the mandatory metrics to be activated — missing: PI Objectives, Stakeholders Satisfaction.',
    );
  });

  it('reports the missing mandatory metrics before the weight total', () => {
    expect(validateFrameworkForActivation([metric('Quality', 0.2)])).toContain('missing:');
  });

  it('rejects weights that add up to less than 1', () => {
    expect(validateFrameworkForActivation([metric(PI, 0.3), metric(STAKEHOLDERS, 0.4)])).toBe(
      'Weights must sum to 1.00 to activate this framework — current total is 0.7.',
    );
  });

  it('rejects weights that add up to more than 1', () => {
    expect(validateFrameworkForActivation([metric(PI, 0.7), metric(STAKEHOLDERS, 0.5)])).toBe(
      'Weights must sum to 1.00 to activate this framework — current total is 1.2.',
    );
  });
});
