import React, { ComponentType } from 'react';
import { MissingComponent } from '../MissingComponent';
import {
  ComponentMap,
  ReactModule,
  isDynamicComponent,
  isSingleComponentEntry,
  isVariantRequested,
  resolveVariant,
} from '../sharedTypes';
import {
  ComponentRendering,
  RouteData,
  isDynamicPlaceholder,
  getDynamicPlaceholderPattern,
  getRenderingParamString,
} from '@sitecore-content-sdk/content/layout';
import { HIDDEN_RENDERING_NAME } from '@sitecore-content-sdk/content';
import { HiddenRendering } from '../HiddenRendering';
import {
  FEaaSComponent,
  FEaaSWrapper,
  BYOCComponent,
  BYOCWrapper,
  BYOC_COMPONENT_RENDERING_NAME,
  BYOC_WRAPPER_RENDERING_NAME,
  FEAAS_COMPONENT_RENDERING_NAME,
  FEAAS_WRAPPER_RENDERING_NAME,
} from '../FEaaS';
import { ChildComponentProps, PlaceholderProps, ComponentForRendering } from './models';

/**
 * Get the renderings for the specified placeholder from the rendering layout data.
 * @param {ComponentRendering | RouteData } rendering rendering data
 * @param {string} name placeholder name
 * @param {boolean} isEditing whether components should be rendered in editing mode
 * @returns {ComponentRendering[]} array of component renderings
 */
export const getPlaceholderRenderings = (
  rendering: ComponentRendering | RouteData,
  name: string,
  isEditing: boolean
) => {
  let result;
  let phName = name.slice();

  /**
   * Process (SXA) dynamic placeholders
   * Find and replace the matching dynamic placeholder e.g 'nameOfContainer-{*}' with the requested e.g. 'nameOfContainer-1'.
   * For Metadata EditMode, we need to keep the raw placeholder name in place.
   */
  if (rendering?.placeholders) {
    Object.entries(rendering.placeholders).forEach(([key, value]) => {
      const patternPlaceholder = isDynamicPlaceholder(key)
        ? getDynamicPlaceholderPattern(key)
        : null;

      if (patternPlaceholder && patternPlaceholder.test(phName)) {
        if (isEditing) {
          phName = key;
        } else {
          rendering.placeholders![phName] = value;
          delete rendering.placeholders![key];
        }
      }
    });
  }

  if (rendering && rendering.placeholders && Object.keys(rendering.placeholders).length > 0) {
    result = rendering.placeholders[phName];
  } else {
    result = null;
  }

  if (!result) {
    console.warn(
      `Placeholder '${phName}' was not found in the current rendering data`,
      JSON.stringify(rendering, null, 2)
    );

    return [];
  }

  return result;
};

/**
 * Get SXA specific params from Sitecore rendering params
 * @param {ComponentRendering} rendering rendering object
 * @returns {object} converted SXA params
 */
export const getSXAParams = (rendering: ComponentRendering): { styles: string } | undefined => {
  if (!rendering.params) return { styles: '' };

  const gridParameters = getRenderingParamString(rendering.params.GridParameters) ?? '';
  const styles = getRenderingParamString(rendering.params.Styles) ?? '';
  const combinedStyles = [gridParameters, styles].filter(Boolean).join(' ');

  if (!combinedStyles) {
    return undefined;
  }

  return { styles: combinedStyles };
};

/**
 * Renders the placeholder when it is empty. The required CSS styles are applied to the placeholder in edit mode.
 *
 * `suppressHydrationWarning` is set because Pages Editor attaches chrome (e.g. `cursor: pointer`
 * styling, click handlers) directly to this element outside of React, which can happen before
 * client-side hydration completes. That DOM mutation is expected in edit mode and isn't something
 * app code can control, so it shouldn't surface as a hydration mismatch.
 * @param {React.ReactNode | React.ReactElement[]} node react node
 * @returns react node
 * @public
 */
export const renderEmptyPlaceholder = (node: React.ReactNode | React.ReactElement[]) => {
  return (
    <div className="sc-jss-empty-placeholder" suppressHydrationWarning>
      {node}
    </div>
  );
};

/**
 * Merge specific placeholder props with component field and params content props.
 * @param {PlaceholderProps} placeholderProps placeholder props
 * @param {ComponentRendering} componentRendering component rendering
 * @returns {ComponentProps} merged props
 */
export function getChildComponentProps<T extends PlaceholderProps>(
  placeholderProps: T,
  componentRendering: ComponentRendering
): ChildComponentProps {
  const fields = { ...(placeholderProps.fields || {}), ...(componentRendering.fields || {}) };
  const params = { ...(placeholderProps.params || {}), ...(componentRendering.params || {}) };
  return {
    fields,
    params: {
      ...params,
      // Provide SXA styles
      ...getSXAParams(componentRendering),
    },
    rendering: componentRendering,
  };
}

/**
 * Get component implemenation from the component map based on the rendering definition.
 * @param {ComponentRendering} renderingDefinition rendering data
 * @param {string} placeholderName name of current placeholder
 * @param {ComponentMap} componentMap component map for the current app
 * @param {React.ComponentClass} [hiddenRenderingComponent] fallback implementation in to be rendered if the rendering is hidden
 * @param {React.ComponentClass} [missingComponentComponent] fallback implementation in case no component is found in the component map
 * @returns {ContentSDKComponet | null} component implementation or null if no component map is provided
 */
export const getComponentForRendering = (
  renderingDefinition: ComponentRendering,
  placeholderName: string,
  componentMap?: ComponentMap,
  hiddenRenderingComponent?: React.ComponentClass | React.FC,
  missingComponentComponent?: React.ComponentClass | React.FC
): ComponentForRendering => {
  const logUnknownComponentError = (variant?: string) => {
    console.error(
      `Placeholder ${placeholderName} contains unknown component ${
        renderingDefinition.componentName
      }${
        variant ? ` (${variant})` : ''
      }. Ensure that a React component exists for it, and that it is registered in your component-map file.`
    );
  };

  if (renderingDefinition.componentName === HIDDEN_RENDERING_NAME) {
    return {
      component: hiddenRenderingComponent ?? HiddenRendering,
      isEmpty: true,
      componentType: 'universal',
    };
  } else if (!renderingDefinition.componentName) {
    return {
      component: () => <></>,
      isEmpty: true,
      componentType: 'universal',
    };
  }

  let component = null;
  if (!componentMap || componentMap.size === 0) {
    console.warn(
      `No components were available in component map to service request for component ${renderingDefinition}`
    );
  } else {
    component = componentMap.get(renderingDefinition.componentName);
  }

  if (!component) {
    // Fallback/defaults for Sitecore Component renderings (in case not defined in component map)
    if (renderingDefinition.componentName === FEAAS_COMPONENT_RENDERING_NAME) {
      return {
        component: FEaaSComponent,
        isEmpty: false,
        componentType: 'universal',
      };
    } else if (renderingDefinition.componentName === FEAAS_WRAPPER_RENDERING_NAME) {
      return {
        component: FEaaSWrapper,
        isEmpty: false,
        componentType: 'universal',
      };
    } else if (renderingDefinition.componentName === BYOC_COMPONENT_RENDERING_NAME) {
      return {
        component: BYOCComponent,
        isEmpty: false,
        componentType: 'universal',
      };
    } else if (renderingDefinition.componentName === BYOC_WRAPPER_RENDERING_NAME) {
      // wrapping with error boundary could cause problems in case where parent component uses withPlaceholder HOCs and tries to access its children props
      // that's why we need to mark BYOC wrapper dynamic
      return {
        component: BYOCWrapper,
        dynamic: true,
        componentType: 'universal',
        isEmpty: false,
      };
    }

    logUnknownComponentError();

    return {
      component: missingComponentComponent ?? MissingComponent,
      isEmpty: true,
      componentType: 'universal',
    };
  }

  // Render SXA Rendering Variant if available
  const exportName = renderingDefinition.params?.FieldNames;
  const variantRequested = isVariantRequested(exportName);

  let renderedComponent: ComponentType | undefined;

  if (!variantRequested) {
    // No variant / Default: the default export, or the single component itself
    renderedComponent = resolveVariant(component as ReactModule) ?? (component as ComponentType);
  } else if (isSingleComponentEntry(component)) {
    // The variant lives inside the component, e.g. dynamic(() => import('...').then(withVariants)):
    // the component receives the rendering (incl. params.FieldNames) and resolves the variant itself
    renderedComponent = component as ComponentType;
  } else {
    // Module object: only an explicitly registered variant is rendered,
    // a missing variant results in MissingComponent (no fallback to Default)
    renderedComponent = resolveVariant(component as ReactModule, exportName);
  }

  if (!renderedComponent) {
    logUnknownComponentError(variantRequested ? exportName : undefined);

    return {
      component: missingComponentComponent ?? MissingComponent,
      isEmpty: true,
      componentType: 'universal',
    };
  }

  const dynamic =
    isDynamicComponent(renderedComponent) ||
    renderingDefinition.componentName === BYOC_WRAPPER_RENDERING_NAME;

  // all dynamic elements will have a separate render prop
  return {
    component: renderedComponent,
    dynamic,
    componentType: (component as ReactModule)
      .componentType as ComponentForRendering['componentType'],
    isEmpty: false,
  };
};

