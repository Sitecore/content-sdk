import { constants } from '@sitecore-content-sdk/core';
import { normalizeUrl } from '@sitecore-content-sdk/core/tools';

/**
 * Resolves the base Edge URL from config. Caller should pass the resolved Edge URL from config.
 * @param {string} [sitecoreEdgeUrl] - The base Edge URL from config. Defaults to platform URL.
 * @internal
 */
const getBaseEdgeUrl = (
  sitecoreEdgeUrl: string = constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT
): string => normalizeUrl(sitecoreEdgeUrl);

/**
 * Generates a URL for accessing Sitecore Edge Platform Content using the provided endpoint and context ID.
 * @param {string} [sitecoreEdgeUrl] - The base endpoint URL for the Edge Platform (resolved at config level). Defaults to platform URL.
 * @returns {string} The complete URL for accessing content through the Edge Platform.
 * @public
 */
export const getEdgeProxyContentUrl = (
  sitecoreEdgeUrl: string = constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT
) => `${getBaseEdgeUrl(sitecoreEdgeUrl)}/v1/content/api/graphql/v1`;

/**
 * Generates a URL for accessing Sitecore Edge Platform Forms using the provided form ID.
 * The context id is sent in the `x-sitecore-contextid` request header by the caller.
 * @param {string} formId - The unique form id.
 * @param {string} [sitecoreEdgeUrl] - The base endpoint URL for the Edge Platform (resolved at config level). Defaults to platform URL.
 * @param {string} [language] - Page language used to load the matching multilingual form version.
 * @returns {string} The complete URL for accessing forms through the Edge Platform.
 * @throws {Error} If `formId` is empty or consists only of dots (`.`, `..`), which URL parsers treat as path segments.
 * @internal
 */
export const getEdgeProxyFormsUrl = (
  formId: string,
  sitecoreEdgeUrl: string = constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT,
  language?: string
) => {
  if (!formId || /^\.+$/.test(formId)) {
    throw new Error(`Invalid form id '${formId}'`);
  }

  const url = `${getBaseEdgeUrl(sitecoreEdgeUrl)}/v1/forms/publisher/${encodeURIComponent(formId)}`;
  return language ? `${url}?language=${encodeURIComponent(language)}` : url;
};
