const PI_CODE_FORMAT_REGEX = /^PI-\d{2}\.\d+$/;

export function normalizePiCode(value: string): string {
  return value.toUpperCase().replace(/\s+/g, '');
}

export function validatePiCodeFormat(code: string): string | null {
  const normalized = normalizePiCode(code);
  if (!normalized) return 'PI period code is required.';
  if (!PI_CODE_FORMAT_REGEX.test(normalized)) {
    return 'PI period code must follow the format PI-YY.N (e.g. PI-26.1)';
  }
  return null;
}

export function createDuplicatePiCodeValidator(
  existingCodes: readonly string[],
  excludeCode?: string,
): (code: string) => string | null {
  const excluded = excludeCode ? normalizePiCode(excludeCode) : null;
  const codeSet = new Set(
    existingCodes.map((c) => normalizePiCode(c)).filter((c) => c !== excluded),
  );
  return (code: string) => {
    const normalized = normalizePiCode(code);
    return codeSet.has(normalized) ? `PI period with code '${normalized}' already exists` : null;
  };
}
