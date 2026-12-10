import {
  isEditorActive,
  QUERY_PARAM_EDITING_SECRET,
  resetEditorChromes,
} from '@sitecore-content-sdk/core/editing';
import { createHash, timingSafeEqual } from 'crypto';
import { GetServerSidePropsContext, GetStaticPropsContext } from 'next';
import { REWRITE_HEADER_NAME } from '../middleware/middleware';
import { EDITING_SECRET_HEADER } from '../editing/constants';

/**
 * Since Sitecore editors do not support Fast Refresh:
 * 1. Subscribe on events provided by webpack.
 * 2. Reset editor chromes when build is finished
 * @param {boolean} [forceReload] force page reload instead of reset chromes
 * @public
 */
export const handleEditorFastRefresh = (forceReload = false): void => {
  if (process.env.NODE_ENV !== 'development' || !isEditorActive()) {
    // Only run if development mode and editor is active
    return;
  }
  const eventSource = new window.EventSource('/_next/webpack-hmr');

  window.addEventListener('beforeunload', () => eventSource.close());

  eventSource.onopen = () => console.log('[Sitecore Editor Fast Refresh Listener] Online');

  eventSource.onmessage = (event) => {
    if (event.data.indexOf('{') === -1) return; // heartbeat

    const payload = JSON.parse(event.data);

    console.debug(`[Sitecore Editor Fast Refresh Listener] Saw event: ${JSON.stringify(payload)}`);

    if (payload.action !== 'built') return;

    if (forceReload) return window.location.reload();

    setTimeout(() => {
      console.log(
        '[Sitecore Editor HMR Listener] Sitecore editor does not support Fast Refresh, reloading chromes...'
      );
      resetEditorChromes();
    }, 500);
  };
};

export const getEditingSecret = (): string => {
  const secret = process.env.SITECORE_EDITING_SECRET;
  if (!secret || secret.length === 0) {
    throw new Error('The SITECORE_EDITING_SECRET environment variable is missing or invalid.');
  }
  return secret;
};

/**
 * Compares two secrets in constant time.
 * @param {unknown} received - The secret received with the request.
 * @param {string | null} [expected] - The configured secret.
 * @returns {boolean} True when both secrets are non-empty and equal.
 * @internal
 */
export const secretsEqual = (received: unknown, expected?: string | null): boolean => {
  if (typeof received !== 'string' || !received || !expected) {
    return false;
  }

  const receivedHash = createHash('sha256').update(received).digest();
  const expectedHash = createHash('sha256').update(expected).digest();

  return timingSafeEqual(receivedHash, expectedHash);
};

/**
 * Returns a copy of query parameters with the editing secret redacted.
 * @param {object} [query] Editing request query parameters.
 * @returns {object} Query parameters with the editing secret redacted.
 * @internal
 */
export const redactEditingSecret = (
  query?: Record<string, unknown>
): Record<string, unknown> | undefined => {
  if (!query || !(QUERY_PARAM_EDITING_SECRET in query)) {
    return query;
  }

  return { ...query, [QUERY_PARAM_EDITING_SECRET]: '[redacted]' };
};

/**
 * Reads the raw configured editing secret without throwing.
 * Empty and whitespace-only values are treated as unset.
 * @returns The trimmed `SITECORE_EDITING_SECRET` value, or an empty string when unset.
 * @internal
 */
export const getConfiguredEditingSecret = (): string => {
  return (process.env.SITECORE_EDITING_SECRET || '').trim();
};

/**
 * Reads Next.js request headers when available (App Router / server actions).
 * Returns null when `headers()` is unavailable so Pages Router callers can continue.
 * @returns {Promise<Headers | null>} The request headers, or null.
 * @internal
 */
export const getEditingRequestHeaders = async (): Promise<Headers | null> => {
  try {
    const { headers } = await import('next/headers');
    return await headers();
  } catch {
    return null;
  }
};

/**
 * Authorizes an editing/Design Library request from the internal secret header.
 * Fail-closed: missing headers, empty env, placeholder, or mismatch → false.
 * @returns {Promise<boolean>} True when the request carries a valid editing secret.
 * @internal
 */
export const isDesignLibraryAuthorizedFromHeaders = async (): Promise<boolean> => {
  const headerList = await getEditingRequestHeaders();
  const envSecret = getEditingSecret();
  return secretsEqual(headerList?.get(EDITING_SECRET_HEADER), envSecret);
};

/**
 * Extracts the path from the Next.js context parameters.
 * @param {GetStaticPropsContext | GetServerSidePropsContext} context - The Next.js context parameters.
 * @returns The extracted path.
 * @public
 */
export const extractPath = (context: GetStaticPropsContext | GetServerSidePropsContext) => {
  return context.params === undefined
    ? '/'
    : Array.isArray(context.params.path)
    ? context.params.path.join('/')
    : context.params.path ?? '/';
};

/**
 * Determines whether context is GetServerSidePropsContext (SSR) or GetStaticPropsContext (SSG)
 * @param {GetServerSidePropsContext | GetStaticPropsContext} context
 * @public
 */
export const isServerSidePropsContext = (
  context: GetServerSidePropsContext | GetStaticPropsContext
): context is GetServerSidePropsContext => {
  return (<GetServerSidePropsContext>context).req !== undefined;
};

/**
 * For App Router application, extracts the site and locale information from the rewrite header which is in format /[site]/[locale]/[...path].
 * @param {Headers} headers - The `Headers` object containing the rewrite header.
 * @returns An object containing the `site` and `locale` extracted from the rewrite header.
 * @public
 */
export const parseRewriteHeader = (headers: Headers) => {
  const rewriteHeader = headers.get(REWRITE_HEADER_NAME);
  const rewriteSegments = rewriteHeader?.split('/').filter((segment) => segment) || [];
  const site = rewriteSegments[0];
  const locale = rewriteSegments[1];
  return { site, locale };
};
