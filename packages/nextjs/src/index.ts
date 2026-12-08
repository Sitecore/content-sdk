export { default as debug } from './debug';

export {
  constants,
  // generic data access
  NativeDataFetcher,
  NativeDataFetcherConfig,
  NativeDataFetcherResponse,
  NativeDataFetcherError,
  enableDebug,
  CacheClient,
  CacheOptions,
  MemoryCacheClient,
} from '@sitecore-content-sdk/core';

export { HTMLLink, HTMLScript } from '@sitecore-content-sdk/content';

export {
  LayoutServiceData,
  LayoutServicePageState,
  LayoutServiceContext,
  LayoutServiceContextData,
  LayoutService,
  LayoutServiceConfig,
  PlaceholderData,
  PlaceholdersData,
  RouteData,
  Field,
  FieldMetadata,
  Item,
  getChildPlaceholder,
  getFieldValue,
  ComponentRendering,
  ComponentFields,
  ComponentParams,
  getContentStylesheetLink,
  getJsonLdSchemas,
  EditMode,
  RenderingType,
} from '@sitecore-content-sdk/content/layout';
export { PageMode, ErrorPage, Page } from '@sitecore-content-sdk/content/client';
export { ComponentLayoutService } from '@sitecore-content-sdk/content/editing';
export { mediaApi } from '@sitecore-content-sdk/content/media';
export {
  DictionaryPhrases,
  DictionaryService,
  DictionaryServiceConfig,
} from '@sitecore-content-sdk/content/i18n';

export {
  personalizeLayout,
  getPersonalizedRewrite,
  getPersonalizedRewriteData,
  getGroomedVariantIds,
  normalizePersonalizedRewrite,
  CdpHelper,
  PersonalizeService,
  getPersonalizeTokens,
  PersonalizeTokensHeaders,
  TokenMap,
} from '@sitecore-content-sdk/content/personalize';

export {
  SitePathService,
  SitePathServiceConfig,
  RedirectsService,
  RedirectsServiceConfig,
  REDIRECT_TYPE_301,
  REDIRECT_TYPE_302,
  REDIRECT_TYPE_SERVER_TRANSFER,
  RedirectInfo,
} from '@sitecore-content-sdk/content/site';

export { StaticPath } from '@sitecore-content-sdk/content';

export {
  SitemapXmlService,
  SitemapXmlServiceConfig,
  ErrorPagesService,
  ErrorPagesServiceConfig,
  RobotsQueryResult,
  RobotsService,
  RobotsServiceConfig,
  ErrorPages,
  SiteInfo,
  SiteResolver,
  SiteInfoService,
  SiteInfoServiceConfig,
  getSiteRewrite,
  getSiteRewriteData,
  normalizeSiteRewrite,
} from '@sitecore-content-sdk/content/site';

export {
  ComponentPropsCollection,
  ComponentPropsError,
  NextjsContentSdkComponent,
  GetComponentServerProps,
} from './sharedTypes/component-props';

export { SitecorePageProps } from './sharedTypes/sitecore-page-props';

export { ComponentPropsService } from './services/component-props-service';

export {
  ComponentPropsReactContext,
  ComponentPropsContextProps,
  ComponentPropsContext,
  useComponentProps,
} from './components/ComponentPropsContext';

export { Link, LinkProps } from './components/Link';
export { RichText, RichTextProps } from './components/RichText';
export { Placeholder } from './components/Placeholder';
export { NextImage } from './components/NextImage';
import * as FEaaSWrapper from './components/FEaaSWrapper';
import * as BYOCWrapper from './components/BYOCWrapper';
export {
  FEaaSClientWrapper,
  FEaaSServerWrapper,
  BYOCClientWrapper,
  BYOCServerWrapper,
} from '@sitecore-content-sdk/react';
export { FEaaSWrapper };
export { FEaaSCacheComponentsServerWrapper } from './components/FEaaSCacheComponentsServerWrapper';
export { BYOCCacheComponentsServerWrapper } from './components/BYOCCacheComponentsServerWrapper';
export { BYOCWrapper };

export {
  ComponentMap,
  Image,
  ImageField,
  ImageFieldValue,
  ImageProps,
  OpenGraphImageField,
  OpenGraphImageFieldValue,
  OpenGraphFields,
  MetadataFields,
  PageMetadataFields,
  OG_CREATION_TIME_TAG,
  OG_MODIFIED_TIME_TAG,
  LinkField,
  LinkFieldValue,
  Text,
  TextField,
  DateField,
  FEaaSComponent,
  FEaaSComponentProps,
  FEaaSComponentParams,
  fetchFEaaSComponentServerProps,
  BYOCComponentParams,
  BYOCComponent,
  BYOCComponentProps,
  BYOCServerWrapperProps,
  fetchBYOCComponentServerProps,
  hasBYOCDataSourceRequest,
  getDesignLibraryStylesheetLinks,
  JsonLdSchema,
  JsonLdSchemaProps,
  File,
  FileField,
  RichTextField,
  DesignLibrary,
  DefaultEmptyFieldEditingComponentImage,
  DefaultEmptyFieldEditingComponentText,
  noopLoadImportMap,
  PlaceholderComponentProps,
  SitecoreProvider,
  SitecoreProviderState,
  SitecoreProviderReactContext,
  withSitecore,
  useSitecore,
  withEditorChromes,
  withAppPlaceholder,
  withPlaceholder,
  withDatasourceCheck,
  ImageSizeParameters,
  withFieldMetadata,
  withEmptyFieldEditingComponent,
  EditingScripts,
  Form,
  ClientEditingChromesUpdate,
  AppPlaceholder,
  AppPlaceholderProps,
  renderEmptyPlaceholder,
  withVariants,
  WithVariantsProps,
  VariantsModule,
} from '@sitecore-content-sdk/react';

export { initContentSdk } from '@sitecore-content-sdk/core';
export type { PersonalizeGeoData } from './proxy/personalize-proxy';
export type { PersonalizeProxyAdapter } from './initialization/proxy/personalize-adapter';
export { personalizeProxyAdapter } from './initialization/proxy/personalize-adapter';
export type { AnalyticsProxyAdapter } from './initialization/proxy/analytics-adapter';
export { analyticsProxyAdapter } from './initialization/proxy/analytics-adapter';
export { DesignLibraryApp } from './components/DesignLibrary/DesignLibraryApp';

export {
  type CachedPageParams,
  getCachedPageParams,
  setCachedPageParams,
} from './cache/page-params';

// Sitecore cache-tag public surface. Kept intentionally small: the cache helpers in the template
// (`getSitecorePage`, `getSitecoreErrorPage`, `getSitecoreDictionary`) and the `createSitecoreRevalidateRouteHandler`
// already cover the end-to-end Sitecore tag flow. Lower-level tag builders and webhook-body parsers remain
// internal so callers don't hand-build Sitecore cache tag strings or duplicate the route handler's logic.
// buildSitecoreItemCacheTag is added as an exception, since it is common to perform GraphQL for additional Sitecore data
// and wanting it to revalidate on publish.
export {
  buildSitecoreDictionaryCacheTag,
  type BuildSitecoreDictionaryCacheTagParams,
  buildSitecoreItemCacheTag,
  type BuildSitecoreItemCacheTagParams,
} from './cache/sitecore-cache-tags';

export {
  collectSitecorePageCacheTags,
  type CollectSitecorePageCacheTagsParams,
} from './cache/sitecore-page-cache-tags';

export { getPageMetadata, type PageMetadataRouteFields } from './metadata/page-metadata';
export { PageMetaTags, type PageMetaTagsProps } from './components/PageMetaTags';
