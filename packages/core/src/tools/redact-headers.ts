/**
 * Value written to debug output in place of a sensitive header value.
 * @internal
 */
export const REDACTED_HEADER_VALUE = '[redacted]';

const SENSITIVE_HEADER_NAMES = new Set(['x-sitecore-editing-secret']);

/**
 * Returns a copy of headers with sensitive values replaced for safe debug logging.
 * Header names are matched case-insensitively. The input object is not modified.
 * @param {Record<string, string | string[]>} headers - Headers as key/value pairs.
 * @returns {Record<string, string | string[]>} Copy of headers safe for logging.
 * @internal
 */
export const redactSensitiveHeaders = (
  headers: Record<string, string | string[]>
): Record<string, string | string[]> => {
  const safeHeaders: Record<string, string | string[]> = {};

  Object.keys(headers).forEach((name) => {
    safeHeaders[name] = SENSITIVE_HEADER_NAMES.has(name.toLowerCase())
      ? REDACTED_HEADER_VALUE
      : headers[name];
  });

  return safeHeaders;
};
