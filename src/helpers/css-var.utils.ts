// Reads a CSS custom property value from the document root at call time.
// Use inside component computed() or lifecycle hooks — never at module level in tests.
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
