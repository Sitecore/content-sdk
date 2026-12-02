import { constants } from '@sitecore-content-sdk/core';
import { normalizeUrl } from '@sitecore-content-sdk/core/tools';
import { ThemingMode } from '../config/models';
import { HTMLLink } from '../models';
import { LayoutServiceContext, LayoutServicePageState, RenderingType } from './models';

export type { ThemingMode };

/**
 * Channel segment for the site theme delivery stylesheet.
 * @public
 */
export const THEMING_DELIVERY_CHANNEL = 'web-css';

/**
 * Returns whether site-level design-token theming is enabled.
 * @param {ThemingMode} mode Theming mode from `sitecore.config`
 * @returns {boolean} Whether site-level theming is enabled
 * @public
 */
export const isSiteThemingEnabled = (mode: ThemingMode): boolean => mode === 'site';

/**
 * Name of the data attribute set on the `<html>` element when site-level design-token theming
 * is enabled. The attribute value is the active theming mode (e.g. `data-sc-theme="site"`), so
 * generated theme CSS can be scoped with `[data-sc-theme]` or `[data-sc-theme="site"]` to avoid
 * overriding variables defined by the application.
 * @public
 */
export const THEMING_HTML_ATTRIBUTE_NAME = 'data-sc-theme';

/**
 * Attributes to spread onto the `<html>` element for site-level design-token theming.
 * The value is the active theming mode.
 * @public
 */
export type ThemingHtmlAttributes = {
  [THEMING_HTML_ATTRIBUTE_NAME]?: Exclude<ThemingMode, 'none'>;
};

/**
 * Returns the attributes to apply to the `<html>` element so that the injected theme stylesheet
 * takes effect. The attribute value is the theming mode (e.g. `data-sc-theme="site"`).
 * Returns an empty object when site-level theming is disabled.
 * @example
 * <html lang="en" {...getThemingHtmlAttributes(scConfig.theming.mode)}>
 * @param {ThemingMode} mode Theming mode from `sitecore.config`
 * @returns {ThemingHtmlAttributes} Attributes for the `<html>` element
 * @public
 */
export const getThemingHtmlAttributes = (mode: ThemingMode): ThemingHtmlAttributes =>
  isSiteThemingEnabled(mode)
    ? { [THEMING_HTML_ATTRIBUTE_NAME]: mode as Exclude<ThemingMode, 'none'> }
    : {};

/**
 * Returns whether the theme delivery endpoint should serve the in-progress (editing) theme.
 * True for Preview and Edit (Pages editor) page states, editor responses that only set
 * `pageEditing`, and Design Library / Design Studio component renderings.
 * @param {LayoutServiceContext} context Layout service context (`layoutData.sitecore.context`)
 * @returns {boolean} Whether the theme stylesheet URL should include `edit=true`
 * @internal
 */
export const isEditingThemeRequested = (context: LayoutServiceContext): boolean =>
  context.pageState === LayoutServicePageState.Preview ||
  context.pageState === LayoutServicePageState.Edit ||
  context.pageEditing === true ||
  context.renderingType === RenderingType.Component;

/**
 * Builds the design-token theme stylesheet URL for a site.
 * `{edge}/authoring/api/v1/themes/delivery/{siteName}/web-css?contextID={clientContextId}`
 * When `edit` is true, `&edit=true` is appended so the endpoint serves the in-progress theme.
 * @param {string} siteName Site name from the layout response
 * @param {string} clientContextId Client Edge context ID
 * @param {string} [sitecoreEdgeUrl] Sitecore Edge Platform URL. Defaults to the platform URL.
 * @param {boolean} [edit] Whether to request the in-progress (editing) theme. Defaults to false.
 * @returns {string} Theme stylesheet URL
 */
export const getThemingStylesheetUrl = (
  siteName: string,
  clientContextId: string,
  sitecoreEdgeUrl: string = constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT,
  edit = false
): string => {
  const href = `${normalizeUrl(
    sitecoreEdgeUrl
  )}/authoring/api/v1/themes/delivery/${encodeURIComponent(
    siteName
  )}/${THEMING_DELIVERY_CHANNEL}?contextID=${encodeURIComponent(clientContextId)}`;

  return edit ? `${href}&edit=true` : href;
};

/**
 * Options for {@link getThemingStylesheetLinks}.
 * @public
 */
export type ThemingStylesheetLinksOptions = {
  /**
   * Theming mode from `sitecore.config` `theming.mode`.
   */
  mode: ThemingMode;
  /**
   * Site name from the layout response (`context.site.name`).
   * No site link is emitted without it.
   */
  siteName?: string;
  /**
   * Client Edge context ID used as `contextID` on the theme URL.
   * No site link is emitted without it.
   */
  clientContextId?: string;
  /**
   * Sitecore Edge Platform URL used as the theme host.
   */
  sitecoreEdgeUrl?: string;
  /**
   * Whether to request the in-progress (editing) theme by appending `edit=true`.
   * Set for Preview, Edit (Pages editor), and Design Library / Design Studio rendering.
   * Defaults to false, which keeps the live theme URL unchanged.
   */
  edit?: boolean;
};

/**
 * Returns `<link>` elements for Sitecore design-token theming.
 * Independent from Design Library stylesheets (`getDesignLibraryStylesheetLinks`).
 * Emits the site-level stylesheet when mode is `site` and `siteName` plus `clientContextId` are provided.
 * @param {ThemingStylesheetLinksOptions} options Theming options
 * @returns {HTMLLink[]} Theme stylesheet links
 * @public
 */
export const getThemingStylesheetLinks = ({
  mode,
  siteName,
  clientContextId,
  sitecoreEdgeUrl = constants.SITECORE_EDGE_PLATFORM_URL_DEFAULT,
  edit = false,
}: ThemingStylesheetLinksOptions): HTMLLink[] => {
  if (!isSiteThemingEnabled(mode) || !siteName || !clientContextId) {
    return [];
  }

  return [
    {
      href: getThemingStylesheetUrl(siteName, clientContextId, sitecoreEdgeUrl, edit),
      rel: 'stylesheet',
    },
  ];
};
