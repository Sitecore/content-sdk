'use server';
import { debug } from '@sitecore-content-sdk/core';
import { ComponentRendering } from '@sitecore-content-sdk/core/layout';
import {
  ServerComponentPreviewEventArgs,
  GeneratedComponentData,
  fetchGeneratedComponentFromCache,
} from '@sitecore-content-sdk/core/codegen';
import { setCache } from '@sitecore-content-sdk/core/utils';
import {
  COMPONENT_UPDATE_CACHE_KEY_PREFIX,
  COMPONENT_PREVIEW_CACHE_KEY_PREFIX,
} from '@sitecore-content-sdk/core/editing';
import { isDesignLibraryAuthorizedFromHeaders } from '../utils/utils';

/**
 * Fail-closed secret check for Design Library server actions.
 * Does not log the token.
 */
const assertEditingSecretAuthorized = async (): Promise<void> => {
  if (await isDesignLibraryAuthorizedFromHeaders()) {
    return;
  }
  debug.editing('empty / invalid editing secret');
  throw new Error('Unauthorized');
};

export type ComponentUpdateModel = {
  /**
   * Unique identifier of the component being updated.
   */
  uid: string;
  /**
   * The updated component rendering data.
   */
  rendering?: ComponentRendering;
  /**
   * Reference to generated component data held in the Sitecore Edge authoring cache.
   */
  cache?: {
    id: string;
    token: string;
  };
};

export type ComponentPreviewModel = {
  /**
   * Unique identifier of the component being updated.
   */
  uid: string;
  /**
   * The data needed for generated component to be rendered on the server
   */
  generatedComponentData?: GeneratedComponentData;
  rendering?: Pick<ComponentRendering, 'fields' | 'params'>;
  /**
   * Error message in case fetching generated component data from secured cache endpoint fails.
   */
  error?: string;
};

export type PreviewEventModel = {
  /**
   * Unique identifier of the component being updated.
   */
  uid: string;
  /**
   * The preview component event arguments in variant generation mode.
   */
  args?: ServerComponentPreviewEventArgs;
};

type ComponentRenderState = {
  uid: string;
  rendering?: Pick<ComponentRendering, 'fields' | 'params'>;
  generatedComponentData?: GeneratedComponentData;
  error?: string;
};

const getServerEdgeUrl = (): string | undefined =>
  process.env.SITECORE_EDGE_URL || process.env.NEXT_PUBLIC_SITECORE_EDGE_URL;

const createComponentRenderState = async (
  uid: string,
  rendering: ComponentRendering | null | undefined,
  cache?: ComponentUpdateModel['cache'],
  reportMissingCache = false
): Promise<ComponentRenderState> => {
  const state: ComponentRenderState = {
    uid,
    rendering: rendering ? { fields: rendering.fields, params: rendering.params } : undefined,
  };

  if (!cache?.id || !cache.token) {
    if (reportMissingCache) {
      state.error = 'No preview event arguments provided';
    }
    return state;
  }

  try {
    state.generatedComponentData = await fetchGeneratedComponentFromCache(
      cache.id,
      cache.token,
      getServerEdgeUrl()
    );
  } catch (error) {
    debug.editing(
      `Error fetching generated component data from cache for Component: ${uid}`,
      error
    );
    state.error = error instanceof Error ? error.message : String(error);
  }

  return state;
};

/**
 * Server action to apply component updates from Design Library. Generated component data is fetched on the server.
 * @param {ComponentUpdateModel} updatedComponent - The component update model containing the UID and optional updated or preview component data.
 * @returns A Promise that resolves when the cache has been updated.
 */
export async function updateComponentAction(updatedComponent: ComponentUpdateModel): Promise<void> {
  await assertEditingSecretAuthorized();
  const { uid, rendering, cache } = updatedComponent;
  debug.editing(`Updating server component cache for Update Component: ${uid}`);
  const state = await createComponentRenderState(uid, rendering, cache);
  setCache(`${COMPONENT_UPDATE_CACHE_KEY_PREFIX}${uid}`, state);
}

/**
 * Server action to preview generated component data fetched from the secured Sitecore Edge cache.
 * @param {PreviewEventModel} previewEvent - The preview event model containing the UID and the preview event arguments with cache information to fetch the generated component data.
 * @param {ComponentRendering} rendering - The component rendering data to use when rendering server side.
 * @returns A Promise that resolves when the cache has been updated.
 */
export async function previewComponentAction(
  previewEvent: PreviewEventModel,
  rendering: ComponentRendering | null
): Promise<void> {
  await assertEditingSecretAuthorized();
  debug.editing(`Updating server component cache for Preview Component: ${previewEvent.uid}`);

  const cache = previewEvent.args?.message?.cache;
  if (!cache) {
    debug.editing(`No preview event arguments provided for Component: ${previewEvent.uid}`);
  }
  const state = await createComponentRenderState(previewEvent.uid, rendering, cache, true);
  setCache(`${COMPONENT_PREVIEW_CACHE_KEY_PREFIX}${previewEvent.uid}`, state);
}
