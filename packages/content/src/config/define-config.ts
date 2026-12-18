import { DefaultRetryStrategy, constants } from '@sitecore-content-sdk/core';
import {
  resolveEdgeUrl,
  SITECORE_EDGE_PLATFORM_HOSTNAME_ENV,
} from '@sitecore-content-sdk/core/tools';
import { DeepPartial, SitecoreConfig, SitecoreConfigInput } from './models';
import { SITECORE_CLI_MODE_ENV_VAR } from '../config-cli';

const { ERROR_MESSAGES } = constants;

/**
 * Reads the environment variables used by {@link buildFallbackConfig} and {@link defineConfig}, each by name.
 * Bundlers can only tell which variables a module depends on when `process.env` is not read as a whole;
 * Next.js, for example, keeps `'use cache'` entries across deployments only for code whose env reads it can name.
 * Add a variable here when `buildFallbackConfig` starts reading it.
 * @returns {Record<string, string | undefined>} env-like record with the variables the config reads
 * @internal
 */
export const readProcessEnv = (): Record<string, string | undefined> => {
  if (typeof process === 'undefined') {
    return {};
  }

  return {
    CSDK_PUBLIC_DEFAULT_LANGUAGE: process.env.CSDK_PUBLIC_DEFAULT_LANGUAGE,
    CSDK_PUBLIC_DEFAULT_SITE: process.env.CSDK_PUBLIC_DEFAULT_SITE,
    CSDK_PUBLIC_PERSONALIZE_SCOPE: process.env.CSDK_PUBLIC_PERSONALIZE_SCOPE,
    CSDK_PUBLIC_SITECORE_API_HOST: process.env.CSDK_PUBLIC_SITECORE_API_HOST,
    CSDK_PUBLIC_SITECORE_API_KEY: process.env.CSDK_PUBLIC_SITECORE_API_KEY,
    CSDK_PUBLIC_SITECORE_DEFAULT_SITE: process.env.CSDK_PUBLIC_SITECORE_DEFAULT_SITE,
    CSDK_PUBLIC_SITECORE_EDGE_CONTEXT_ID: process.env.CSDK_PUBLIC_SITECORE_EDGE_CONTEXT_ID,
    CSDK_PUBLIC_SITECORE_EDGE_PLATFORM_HOSTNAME: process.env.CSDK_PUBLIC_SITECORE_EDGE_PLATFORM_HOSTNAME,
    NEXT_PUBLIC_PERSONALIZE_SCOPE: process.env.NEXT_PUBLIC_PERSONALIZE_SCOPE,
    NEXT_PUBLIC_SITECORE_API_HOST: process.env.NEXT_PUBLIC_SITECORE_API_HOST,
    NEXT_PUBLIC_SITECORE_API_KEY: process.env.NEXT_PUBLIC_SITECORE_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
    PERSONALIZE_MIDDLEWARE_CDP_TIMEOUT: process.env.PERSONALIZE_MIDDLEWARE_CDP_TIMEOUT,
    PERSONALIZE_MIDDLEWARE_EDGE_TIMEOUT: process.env.PERSONALIZE_MIDDLEWARE_EDGE_TIMEOUT,
    SITECORE_API_HOST: process.env.SITECORE_API_HOST,
    SITECORE_API_KEY: process.env.SITECORE_API_KEY,
    SITECORE_DEFAULT_LANGUAGE: process.env.SITECORE_DEFAULT_LANGUAGE,
    SITECORE_DEFAULT_SITE: process.env.SITECORE_DEFAULT_SITE,
    SITECORE_EDGE_CLIENT_CONTEXT_ID: process.env.SITECORE_EDGE_CLIENT_CONTEXT_ID,
    SITECORE_EDGE_CONTEXT_ID: process.env.SITECORE_EDGE_CONTEXT_ID,
    SITECORE_EDITING_SECRET: process.env.SITECORE_EDITING_SECRET,
    SITECORE_PERSONALIZE_SCOPE: process.env.SITECORE_PERSONALIZE_SCOPE,
    [SITECORE_EDGE_PLATFORM_HOSTNAME_ENV]: process.env[SITECORE_EDGE_PLATFORM_HOSTNAME_ENV],
    [SITECORE_CLI_MODE_ENV_VAR]: process.env[SITECORE_CLI_MODE_ENV_VAR],
  };
};

/**
 * Default Sitecore config values sourced from an env-like record (e.g. `process.env` or
 * values mapped from an Angular `environment` object). Shared by {@link getFallbackConfig}
 * and framework-specific define-config wrappers.
 * @param {Record<string, string | undefined>} env - String key/value map using the same names as Node / Sitecore CLI env vars
 * @returns {SitecoreConfig} default config before merging `sitecore.config` overrides
 * @internal
 */
export const buildFallbackConfig = (env: { [key: string]: string | undefined }): SitecoreConfig => {
  const rawEdgeUrl =
    env.CSDK_PUBLIC_SITECORE_EDGE_PLATFORM_HOSTNAME || env[SITECORE_EDGE_PLATFORM_HOSTNAME_ENV];
  return {
    api: {
      edge: {
        contextId: env.SITECORE_EDGE_CONTEXT_ID || '',
        clientContextId:
          env.SITECORE_EDGE_CLIENT_CONTEXT_ID || env.CSDK_PUBLIC_SITECORE_EDGE_CONTEXT_ID || '',
        edgeUrl: resolveEdgeUrl(rawEdgeUrl),
      },
      local: {
        apiKey:
          env.SITECORE_API_KEY ||
          env.CSDK_PUBLIC_SITECORE_API_KEY ||
          env.NEXT_PUBLIC_SITECORE_API_KEY ||
          '',
        apiHost:
          env.SITECORE_API_HOST ||
          env.CSDK_PUBLIC_SITECORE_API_HOST ||
          env.NEXT_PUBLIC_SITECORE_API_HOST ||
          '',
        path: '/sitecore/api/graph/edge',
      },
    },
    editingSecret: env.SITECORE_EDITING_SECRET || 'editing-secret-missing',
    retries: {
      count: 3,
      retryStrategy: new DefaultRetryStrategy({
        statusCodes: [429, 502, 503, 504, 520, 521, 522, 523, 524],
      }),
    },
    redirects: {
      enabled: env.NODE_ENV !== 'development',
      locales: ['en'],
    },
    multisite: {
      enabled: true,
      useCookieResolution: () => false,
      useQueryResolution: () => true,
    },
    personalize: {
      enabled: env.NODE_ENV !== 'development',
      edgeTimeout: parseInt(env.PERSONALIZE_MIDDLEWARE_EDGE_TIMEOUT || '', 10) || 400,
      cdpTimeout: parseInt(env.PERSONALIZE_MIDDLEWARE_CDP_TIMEOUT || '', 10) || 400,
      scope:
        env.SITECORE_PERSONALIZE_SCOPE ||
        env.CSDK_PUBLIC_PERSONALIZE_SCOPE ||
        env.NEXT_PUBLIC_PERSONALIZE_SCOPE ||
        '',
      channel: 'WEB',
      currency: 'USD',
    },
    defaultSite:
      env.SITECORE_DEFAULT_SITE ||
      env.CSDK_PUBLIC_SITECORE_DEFAULT_SITE ||
      env.CSDK_PUBLIC_DEFAULT_SITE ||
      '',
    defaultLanguage: env.SITECORE_DEFAULT_LANGUAGE || env.CSDK_PUBLIC_DEFAULT_LANGUAGE || 'en',
    layout: {
      formatLayoutQuery: null,
    },
    dictionary: {
      caching: {
        enabled: true,
        timeout: 60,
      },
    },
    rewriteMediaUrls: false,
    disableCodeGeneration: false,
  };
};

/**
 * Provides default initial values for SitecoreConfig from `process.env`
 * TODO: remove in favor of buildFallbackConfig
 * @returns default config
 * @internal
 */
export const getFallbackConfig = (): SitecoreConfig => {
  return buildFallbackConfig(readProcessEnv());
};

/**
 * Deep merge utility that skips undefined or empty string values in the override.
 * @param {T} base base value
 * @param {DeepPartial<T>} [override] override value
 * @internal
 */
export function deepMerge<T>(base: T, override?: DeepPartial<T>): T {
  if (!override) return base;

  const result: T = { ...base };

  for (const key in override) {
    if (!Object.prototype.hasOwnProperty.call(override, key)) continue;

    const typedKey = key as keyof T;
    const baseValue = base[typedKey];
    const overrideValue = override[typedKey];

    // Skip undefined and empty string overrides
    if (overrideValue === undefined || overrideValue === '') {
      continue;
    }

    if (
      typeof overrideValue === 'object' &&
      overrideValue !== null &&
      !Array.isArray(overrideValue) &&
      Object.getPrototypeOf(overrideValue) === Object.prototype
    ) {
      result[typedKey] = deepMerge(baseValue, overrideValue);
    } else {
      result[typedKey] = overrideValue as T[typeof typedKey];
    }
  }

  return result;
}

/**
 * Resolves sitecore config based on base config and overrides
 * @param {SitecoreConfig} base base sitecore config object
 * @param {SitecoreConfig} override override sitecore config object
 * @returns resolved SitecoreConfig object
 */
const resolveConfig = (base: SitecoreConfig, override: SitecoreConfigInput): SitecoreConfig => {
  const result: SitecoreConfig = deepMerge(base, override);

  if (Number.isNaN(result.personalize.cdpTimeout) || !result.personalize.cdpTimeout) {
    result.personalize.cdpTimeout = base.personalize.cdpTimeout;
  }
  if (Number.isNaN(result.personalize.edgeTimeout) || !result.personalize.edgeTimeout) {
    result.personalize.edgeTimeout = base.personalize.edgeTimeout;
  }
  // Resolve edge URL at config level so consumers use the resolved value directly
  result.api.edge.edgeUrl = resolveEdgeUrl(result.api.edge.edgeUrl);

  return result;
};

const validateApiConfiguration = (config: SitecoreConfigInput): void => {
  const isBrowser = typeof window !== 'undefined';
  const hasEdgeContextId = !!config.api?.edge?.contextId;
  const hasClientContextId = !!config.api?.edge?.clientContextId;
  const hasLocalCreds = !!config.api?.local?.apiHost && !!config.api?.local?.apiKey;

  // Server-side: allow Edge OR Local; clientContextId alone is NOT sufficient
  if (!isBrowser) {
    if (!hasEdgeContextId && !hasLocalCreds) {
      throw new Error(ERROR_MESSAGES.MV_007);
    }
    if (hasEdgeContextId && !hasClientContextId) {
      // eslint-disable-next-line no-console
      if (process.env.NODE_ENV === 'development') {
        console.warn(ERROR_MESSAGES.MV_006);
      }
    }
    return; // validation complete on the server
  }

  // Browser-side warning (runs only if contextId exists but clientContextId is missing)
  if (isBrowser && !hasClientContextId) {
    // eslint-disable-next-line no-console
    if (process.env.NODE_ENV === 'development') {
      console.warn(ERROR_MESSAGES.MV_006);
    }
  }
};

/**
 * The paths to validate the config object during build time.
 */
type ProxyValidationPaths = {
  'api.edge.contextId': string;
  'api.local.apiKey': string;
};

/**
 * The validator for the config object during build time.
 */
type ProxyValidator = (config: SitecoreConfigInput) => void;

/**
 * The validators for the config object during build time.
 * Validators are called when the literal path of the config object is accessed.
 */
const PROPERTY_VALIDATORS: Record<string, ProxyValidator> = {
  'api.edge.contextId': validateApiConfiguration,
  'api.local.apiKey': validateApiConfiguration,
};

/**
 * Creates a proxy for the config object to validate the config object during build time.
 * @param {SitecoreConfig} config - The config object to create a proxy for.
 * @returns {SitecoreConfig} The proxy for the config object.
 */
const createConfigProxy = (config: SitecoreConfig) => {
  const validated = new Set<keyof ProxyValidationPaths>();

  const createProxy = (target: SitecoreConfig, propPath = '') => {
    return new Proxy<SitecoreConfig>(target, {
      get(obj, prop, receiver) {
        // Skip symbol properties, do not attempt to stringify them
        // Type safety check
        if (typeof prop === 'symbol') {
          return Reflect.get(obj, prop, receiver);
        }

        const fullPath = propPath ? `${propPath}.${prop}` : prop;

        const value = Reflect.get(obj, prop, receiver);

        if (
          fullPath in PROPERTY_VALIDATORS &&
          !validated.has(fullPath as keyof ProxyValidationPaths)
        ) {
          const validator = PROPERTY_VALIDATORS[fullPath as keyof ProxyValidationPaths];
          validator(config);
          validated.add(fullPath as keyof ProxyValidationPaths);
        }

        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          return createProxy(value, fullPath);
        }

        return value;
      },
    });
  };

  return createProxy(config);
};

/**
 * Accepts a SitecoreConfigInput object and returns full sitecore configuration
 * @param {SitecoreConfigInput} config override values to be written over default config settings
 * @param {Record<string, string | undefined>} [env] optional env-like record to source default config values from; defaults to `process.env` when not provided
 * @returns {SitecoreConfig} full sitecore configuration to use in application
 * @public
 */
export const defineConfig = (
  config: SitecoreConfigInput = {},
  env?: Record<string, string | undefined>
): SitecoreConfig => {
  const runtimeEnv = env || readProcessEnv();
  const fallback = buildFallbackConfig(runtimeEnv);
  const resolvedConfig = resolveConfig(fallback, config);

  const isCLI = runtimeEnv?.[SITECORE_CLI_MODE_ENV_VAR] === 'true';

  // At `build time`, we create a proxy for the config object to validate the config by
  // accessing the literal paths instead of validating the whole object at once.
  // At `runtime` all the config should be validated to fail fast in case of invalid configuration.
  if (isCLI) {
    return createConfigProxy(resolvedConfig);
  }

  validateApiConfiguration(resolvedConfig);

  return resolvedConfig;
};
