import { ComponentType } from 'react';

/**
 * React component import with account for custom exports
 */
export type ReactJssComponent = (ComponentType | ReactModule) & { isClient?: boolean };

/**
 * SXA uses custom default export name
 */
export const DEFAULT_EXPORT_NAME = 'Default';

/**
 * React component import with account for custom exports
 * @public
 */
export type ReactContentSdkComponent = (ComponentType | ReactModule) & {
  componentType?: 'server' | 'client' | 'universal';
};

/**
 * The type of the React module.
 * @public
 */
export type ReactModule = {
  /**
   * Custom exports
   */
  [key: string]: unknown;
  /**
   * Default module export
   */
  Default?: ComponentType;
  /**
   * Default non-standard export
   */
  default?: ComponentType;
};

/**
 * Determines whether an SXA rendering variant other than the default one is requested
 * @param {string} [exportName] requested variant (`rendering.params.FieldNames`)
 * @returns {boolean} true when a non-default variant is requested
 * @internal
 */
export const isVariantRequested = (exportName?: string): exportName is string =>
  !!exportName && exportName !== DEFAULT_EXPORT_NAME;

/**
 * Resolves the component of the requested SXA rendering variant from a component module:
 * the export named by `exportName`, or the `default` / `Default` export when no variant is requested.
 * @param {ReactModule} module component module with the variants as named exports
 * @param {string} [exportName] requested variant (`rendering.params.FieldNames`)
 * @returns {ComponentType | undefined} variant component, or undefined when the module does not export it
 * @internal
 */
export const resolveVariant = (
  module: ReactModule,
  exportName?: string
): ComponentType | undefined =>
  isVariantRequested(exportName)
    ? (module[exportName] as ComponentType | undefined)
    : module.default || module.Default;

/**
 * Component type returned from component builder / factory
 */
export type LazyComponentType = ComponentType & {
  // all elements created with nextjs dynamic() will have a separate render prop
  // react elements will not have it - so it's optional here
  render?: { [key: string]: unknown };
};

/**
 * Determines whether a component map entry is a single React component (function component,
 * class component, `forwardRef` or `memo`) rather than a module object whose keys are the variants.
 * A single component receives every variant request and resolves the variant itself
 * (e.g. `dynamic(() => import('...').then(withVariants))`).
 * @param {unknown} entry component map entry
 * @returns {boolean} true when the entry is a single React component
 * @internal
 */
export const isSingleComponentEntry = (entry: unknown): boolean =>
  typeof entry === 'function' ||
  // forwardRef / memo components are objects marked by React with $$typeof
  (typeof entry === 'object' && entry !== null && '$$typeof' in entry);

/**
 * Display name Next.js assigns to components created with App Router `dynamic()`
 */
const LOADABLE_COMPONENT_DISPLAY_NAME = 'LoadableComponent';

/**
 * Determines whether the component was created with Next.js `dynamic()`.
 * - Pages Router: `dynamic()` returns a `forwardRef` component exposing `render.preload`
 * - App Router: `dynamic()` returns a function component named `LoadableComponent`
 * @param {unknown} component component to check
 * @returns {boolean} true when the component is a dynamic (lazy) component
 * @internal
 */
export const isDynamicComponent = (component: unknown): boolean => {
  if (!component) return false;

  const lazyComponent = component as LazyComponentType;

  return (
    !!lazyComponent.render?.preload ||
    lazyComponent.displayName === LOADABLE_COMPONENT_DISPLAY_NAME
  );
};

/**
 * The type of the component map.
 * @public
 */
export type ComponentMap<TComponent extends ReactContentSdkComponent = ReactContentSdkComponent> =
  Map<string, TComponent>;
