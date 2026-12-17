/**
 * Returns a non-empty trimmed revalidation secret, or `undefined` when unset or whitespace-only.
 * An explicit `secretOption` (including an empty string) wins over `envValue`.
 * @param {string | undefined} secretOption - Explicit secret from handler options.
 * @param {string | undefined} envValue - Secret from `process.env` (e.g. `SITECORE_REVALIDATE_SECRET`).
 * @returns {string | undefined} The resolved secret.
 * @internal
 */
export function resolveConfiguredRevalidateSecret(
  secretOption: string | undefined,
  envValue: string | undefined
): string | undefined {
  const raw = secretOption !== undefined ? secretOption : envValue;
  const trimmed = raw?.trim();
  return trimmed || undefined;
}
