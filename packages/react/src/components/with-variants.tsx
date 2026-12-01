import React, { ComponentType } from 'react';
import { ComponentRendering } from '@sitecore-content-sdk/content/layout';
import { MissingComponent } from './MissingComponent';
import { ReactModule, isVariantRequested, resolveVariant } from './sharedTypes';

/**
 * Props received by the component returned from {@link withVariants}
 * @public
 */
export type WithVariantsProps = {
  [prop: string]: unknown;
  /**
   * Rendering data; `rendering.params.FieldNames` holds the requested SXA rendering variant
   */
  rendering?: ComponentRendering;
};

/**
 * Component module with the variants as named exports.
 * Loosely typed so that any module namespace (with variants having their own props) can be passed.
 * @public
 */
export type VariantsModule = { [exportName: string]: unknown };

/**
 * Creates a component that renders the SXA rendering variant (module export)
 * requested by `rendering.params.FieldNames`. When no variant is requested (`FieldNames` is empty or `Default`),
 * the `default` / `Default` export is rendered. A missing variant renders `MissingComponent`.
 *
 * Use it with Next.js `dynamic()` in the component map, so that all the variants of a lazy component
 * are available without registering each of them:
 * @example
 * const Promo = dynamic(() => import('src/components/Promo').then(withVariants));
 *
 * export const componentMap = new Map([['Promo', Promo]]);
 *
 * The helper is stateless: Next.js `dynamic()` runs the loader (and so `withVariants`) once per
 * `dynamic()` instance and reuses the result, and the variant is resolved from props on each render.
 * @param {VariantsModule} variantsModule component module containing the variants as named exports
 * @returns {ComponentType<WithVariantsProps>} component resolving the variant at render time
 * @public
 */
export const withVariants = (variantsModule: VariantsModule): ComponentType<WithVariantsProps> => {
  const module = variantsModule as ReactModule;

  const VariantsComponent = (props: WithVariantsProps) => {
    const exportName = props.rendering?.params?.FieldNames;

    const Variant = resolveVariant(module, exportName) as
      | ComponentType<WithVariantsProps>
      | undefined;

    if (!Variant) {
      const errorOverride = isVariantRequested(exportName)
        ? `Variant "${exportName}" is not exported by the component module.`
        : 'Default variant is not exported by the component module.';

      return <MissingComponent rendering={props.rendering} errorOverride={errorOverride} />;
    }

    return <Variant {...props} />;
  };

  VariantsComponent.displayName = 'WithVariants';

  return VariantsComponent;
};
