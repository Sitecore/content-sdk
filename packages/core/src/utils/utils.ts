import { ClientError } from 'graphql-request';
import { IncomingHttpHeaders, IncomingMessage, OutgoingMessage } from 'http';
import { ParsedUrlQueryInput } from 'querystring';
import isServer from './is-server';

/**
 * Omit properties from T that are in K. This is a simplified version of TypeScript's built-in `Omit` utility type.
 * Since default `Omit` doesn't support indexing types, we had to introduce this custom implementation.
 * @public
 */
// eslint-disable-next-line prettier/prettier
export type EnhancedOmit<T, K extends PropertyKey> = { [P in keyof T as Exclude<P, K>]: T[P] };

/**
 * note: encodeURIComponent is available via browser (window) or natively in node.js
 * if you use another js engine for server-side rendering you may not have native encodeURIComponent
 * and would then need to install a package for that functionality
 * @param {ParsedUrlQueryInput} params query string parameters
 * @returns {string} query string
 */
function getQueryString(params: ParsedUrlQueryInput) {
  return Object.keys(params)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
    .join('&');
}

/**
 * Resolves a base URL that may contain query string parameters and an additional set of query
 * string parameters into a unified string representation.
 * @param {string} urlBase the base URL that may contain query string parameters
 * @param {ParsedUrlQueryInput} params query string parameters
 * @returns a URL string
 * @throws {RangeError} if the provided url is an empty string
 * @public
 */
export function resolveUrl(urlBase: string, params: ParsedUrlQueryInput = {}): string {
  if (!urlBase) {
    throw new RangeError('url must be a non-empty string');
  }

  // This is a better way to work with URLs since it handles different user input
  // edge cases. This works in Node and all browser except IE11.
  // https://developer.mozilla.org/en-US/docs/Web/API/URL
  // TODO: Verify our browser support requirements.
  if (isServer()) {
    const url = new URL(urlBase);
    for (const key in params) {
      if ({}.hasOwnProperty.call(params, key)) {
        url.searchParams.append(key, String(params[key]));
      }
    }
    const result = url.toString();
    return result;
  }

  const qs = getQueryString(params);
  const result = urlBase.indexOf('?') !== -1 ? `${urlBase}&${qs}` : `${urlBase}?${qs}`;
  return result;
}

/**
 * Checks if the given URL is an absolute URL
 * @param {string} url - The URL to check.
 * @returns {boolean} - Returns true if the URL is an absolute URL, otherwise false.
 * @public
 */
export const isAbsoluteUrl = (url: string) => {
  if (!url) {
    return false;
  }

  if (typeof url !== 'string') {
    throw new TypeError('Expected a string');
  }

  return /^[a-z][a-z0-9+.-]*:/.test(url);
};

/**
 * Indicates whether the error is a timeout error
 * @param {unknown} error error
 * @returns {boolean} is timeout error
 * @public
 */
export const isTimeoutError = (error: unknown) => {
  return (error as ClientError).response?.status === 408 || (error as Error).name === 'AbortError';
};

/**
 * Converts a string value in a regex pattern allowing wildcard matching
 * @param {string} pattern input with wildcards i.e. site.*.com
 * @returns {string} modified string that can be used as regexp input
 */
const convertToWildcardRegex = (pattern: string) => {
  return '^' + pattern.replace(/\//g, '\\/').replace(/\./g, '\\.').replace(/\*/g, '.*') + '$';
};

/**
 * Gets allowed origins from JSS_ALLOWED_ORIGINS env variable
 * @returns {string[]} list of allowed origins from JSS_ALLOWED_ORIGINS env variable
 * @public
 */
export const getAllowedOriginsFromEnv = () =>
  process.env.JSS_ALLOWED_ORIGINS
    ? process.env.JSS_ALLOWED_ORIGINS.replace(' ', '').split(',')
    : [];

/**
 * Tests origin from incoming request against allowed origins list that can be
 * set in JSS's JSS_ALLOWED_ORIGINS env variable, passed via allowedOrigins param and/or
 * be already set in Access-Control-Allow-Origin by other logic.
 * Applies Access-Control-Allow-Origin and Access-Control-Allow-Methods on match
 * Also applies Access-Control-Allow-Headers for preflight requests
 * @param {IncomingMessage} req incoming request
 * @param {OutgoingMessage} res response to set CORS headers for
 * @param {string[]} [allowedOrigins] additional list of origins to test against
 * @returns true if incoming origin matches the allowed lists, false when it does not
 * @deprecated use getEnforcedCorsHeaders instead
 * @public
 */
export const enforceCors = (
  req: IncomingMessage,
  res: OutgoingMessage,
  allowedOrigins?: string[]
): boolean => {
  // origin in not present for non-CORS requests (e.g. server-side) - so we skip the checks
  if (!req.headers.origin) {
    return true;
  }
  // 3 sources of allowed origins are considered:
  // the env value
  const defaultAllowedOrigins = getAllowedOriginsFromEnv();
  // the allowedOrigins prop
  allowedOrigins = defaultAllowedOrigins.concat(allowedOrigins || []);
  // and the existing CORS header, if present (i.e. set by nextjs config)
  const presetCors = res.getHeader('Access-Control-Allow-Origin');
  if (presetCors) {
    allowedOrigins.push(presetCors as string);
  }

  const origin = req.headers.origin;
  if (
    origin &&
    allowedOrigins.some(
      (allowedOrigin) =>
        origin === allowedOrigin || new RegExp(convertToWildcardRegex(allowedOrigin)).test(origin)
    )
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, DELETE, PUT, PATCH');

    // set the allowed headers for preflight requests
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    return true;
  }
  return false;
};

/**
 * Gets enforced CORS headers
 * @param {string} requestMethod - The HTTP method of the request.
 * @param {IncomingHttpHeaders | Headers} headers - The headers of the request.
 * @param {string | string[]} presetCorsHeader - The preset CORS header.
 * @param {string[]} [allowedOrigins] - The allowed origins.
 * @returns {Record<string, string>} - The enforced CORS headers.
 * @public
 */
export const getEnforcedCorsHeaders = ({
  requestMethod,
  headers,
  presetCorsHeader,
  allowedOrigins = [],
}: {
  requestMethod: string | undefined;
  headers: IncomingHttpHeaders | Headers;
  presetCorsHeader?: string | string[];
  allowedOrigins?: string[];
}) => {
  // ugly but gotta satisfy both node.js and web fetch Headers interface somehow
  const origin = (headers as Headers).get
    ? (headers as Headers).get('origin')
    : (headers as IncomingHttpHeaders).origin;
  if (!origin) {
    return {};
  }
  // 3 sources of allowed origins are considered:
  // the env value
  const defaultAllowedOrigins = getAllowedOriginsFromEnv();
  // the allowedOrigins prop
  allowedOrigins = defaultAllowedOrigins.concat(allowedOrigins || []);
  // and the existing CORS header, if provided (i.e. from nextjs config)
  if (presetCorsHeader) {
    allowedOrigins.push(presetCorsHeader as string);
  }

  if (
    origin &&
    allowedOrigins.some(
      (allowedOrigin) =>
        origin === allowedOrigin || new RegExp(convertToWildcardRegex(allowedOrigin)).test(origin)
    )
  ) {
    const corsHeaders: { [key: string]: string } = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
      'x-middleware-cache': 'no-cache',
      'Cache-Control': 'no-store, must-revalidate',
    };
    // set the allowed headers for preflight requests
    if (requestMethod === 'OPTIONS') {
      corsHeaders['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    }

    return corsHeaders;
  }
  return null;
};

/**
 * Determines whether the given input is a regular expression or resembles a URL.
 * @param {string} input - The input string to evaluate.
 * @returns {'regex' | 'url'} - Returns 'url' if the input looks like a URL, otherwise 'regex'.
 * @public
 */
export const isRegexOrUrl = (input: string): 'regex' | 'url' => {
  // Remove the trailing slash.
  input = input.slice(0, -1);

  // Check if the string resembles a URL.
  const isUrlLike =
    /^\/[a-zA-Z0-9\-\/]+(\?([a-zA-Z0-9\-_]+=[a-zA-Z0-9\-_]+)(&[a-zA-Z0-9\-_]+=[a-zA-Z0-9\-_]+)*)?$/.test(
      input
    );

  if (isUrlLike) {
    return 'url';
  }

  // If it doesn't resemble a URL, it's likely a regular expression.
  return 'regex';
};

/**
 * Whether an href is a javascript: URL that React blocks.
 * Case-insensitive. Allows leading spaces and control characters, and tab or
 * newline characters between the letters of the scheme.
 * @see https://github.com/facebook/react/blob/main/packages/react-dom-bindings/src/shared/sanitizeURL.js
 * @param {string} url candidate href
 * @returns {boolean} true when the URL uses the javascript protocol
 * @internal
 */
export function isJavascriptUrl(url: string): boolean {
  // Control characters are intentional: this matches the javascript: URLs React blocks.
  // eslint-disable-next-line no-control-regex
  return /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i.test(
    url
  );
}

/**
 * Compares two URLSearchParams objects to determine if they are equal.
 * @param {URLSearchParams} params1 - The first set of URL search parameters.
 * @param {URLSearchParams} params2 - The second set of URL search parameters.
 * @returns {boolean} - Returns true if the parameters are equal, otherwise false.
 * @public
 */
export const areURLSearchParamsEqual = (
  params1: URLSearchParams,
  params2: URLSearchParams
): boolean => {
  // Generates a sorted string representation of URL search parameters.
  const getSortedParamsString = (params: URLSearchParams): string => {
    return [...params.entries()]
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([key, value]) => `${key}=${value}`)
      .join('&');
  };

  // Compare the sorted strings of both parameter sets.
  return getSortedParamsString(params1) === getSortedParamsString(params2);
};

/**
 * Escapes non-special "?" characters in a string or regex.
 * - For regex patterns that start with `^` or end with `$`, it returns the pattern unchanged.
 * - For other strings, it escapes literal "?" characters but preserves regex quantifiers and special patterns.
 * @param {string} input - The input string or regex pattern.
 * @returns {string} - The modified string or regex with non-special "?" characters escaped.
 * @public
 */
export const escapeNonSpecialQuestionMarks = (input: string): string => {
  // If the input is already a regex pattern (starts with ^ or ends with $), return it unchanged
  if (input.startsWith('^') || input.endsWith('$')) {
    return input;
  }

  // For non-regex strings, escape literal "?" characters
  return input.replace(/\?/g, '\\?');
};

/**
 * Merges two URLSearchParams objects. If both objects contain the same key, the value from the second object overrides the first.
 * @param {URLSearchParams} params1 - The first set of URL search parameters.
 * @param {URLSearchParams} params2 - The second set of URL search parameters.
 * @returns {string} - A string representation of the merged URL search parameters.
 * @public
 */
export const mergeURLSearchParams = (
  params1: URLSearchParams,
  params2: URLSearchParams
): string => {
  const merged = new URLSearchParams();

  // Add all keys and values from the first object.
  for (const [key, value] of params1.entries()) {
    merged.set(key, value);
  }

  // Add all keys and values from the second object, replacing existing ones.
  for (const [key, value] of params2.entries()) {
    merged.set(key, value);
  }

  return merged.toString();
};
