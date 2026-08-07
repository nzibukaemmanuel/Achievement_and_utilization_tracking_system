export enum ProjectType {
  // Client is a deprecated alias for External, kept temporarily so not-yet-migrated call sites still compile; remove once nothing references ProjectType.Client
  Client = 'External',
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values -- see Client alias above
  External = 'External',
  Internal = 'Internal',
}
