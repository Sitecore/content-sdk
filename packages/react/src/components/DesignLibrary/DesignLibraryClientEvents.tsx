'use client';
import React, { useEffect, useRef } from 'react';
import * as dlHelpers from '@sitecore-content-sdk/core/editing';
import * as codegen from '@sitecore-content-sdk/core/codegen';
import {
  DesignLibraryPreviewEventsProps,
  DesignLibraryVariantGenerationEventsProps,
  PreviewComponentAction,
  UpdateComponentAction,
} from './models';

let {
  getDesignLibraryComponentPropsEvent,
  addServerComponentPreviewHandler,
  getDesignLibraryImportMapEvent,
  addStyleElement,
  sendErrorEvent,
} = codegen;
let { getDesignLibraryStatusEvent, addComponentUpdateHandler, postToDesignLibrary } = dlHelpers;

const emptyUpdateComponentAction: UpdateComponentAction = async () => {
  return;
};

const emptyPreviewComponentAction: PreviewComponentAction = async () => {
  return;
};

export const __mockDependencies = (mocks: any) => {
  postToDesignLibrary = mocks.postToDesignLibrary;
  addComponentUpdateHandler = mocks.addComponentUpdateHandler;
  addServerComponentPreviewHandler = mocks.addServerComponentPreviewHandler;
  getDesignLibraryImportMapEvent = mocks.getDesignLibraryImportMapEvent;
  getDesignLibraryComponentPropsEvent = mocks.getDesignLibraryComponentPropsEvent;
  addStyleElement = mocks.addStyleElement;
  sendErrorEvent = mocks.sendErrorEvent;
};

/**
 * Design Library component for rendering server components in app router application.
 * DesignLibraryPreviewEvents component serves as a communication bridge between DesignLibraryServer and the Design Studio on the client side.
 * It posts messages to Design Library Studio and sets up handlers to receive updates and previews which are then passed to the server component via server function updateServerComponentAction.
 * @param {DesignLibraryPreviewEventsProps} props The props. {@link DesignLibraryPreviewEventsProps}
 * @returns {JSX.Element} empty JSX element.
 */
export const DesignLibraryPreviewEvents = ({
  designLibraryStatus,
  component,
  updateComponentAction = emptyUpdateComponentAction,
}: DesignLibraryPreviewEventsProps) => {
  useEffect(() => {
    if (!component?.uid) return;

    postToDesignLibrary(getDesignLibraryStatusEvent(designLibraryStatus, component.uid, true));

    const unsubUpdate = addComponentUpdateHandler(component, (rendering) => {
      updateComponentAction({ uid: rendering.uid!, rendering });
    });

    return () => {
      unsubUpdate && unsubUpdate();
    };
  }, [component, designLibraryStatus, updateComponentAction]);

  return <></>;
};

/**
 * Design Library component for rendering server components in app router application.
 * DesignLibraryVariantGenerationEvents component serves as a communication bridge between DesignLibraryServer and the Design Studio on the client side in variant generation mode.
 * It posts messages to Design Library Studio and sets up handlers to receive updates and previews which are then passed to the server component via server function updateServerComponentAction.
 * If the import map is not present then the import map error will be sent to Design Studio.
 * @param {DesignLibraryVariantGenerationEventsProps} props The props. {@link DesignLibraryVariantGenerationEventsProps}
 * @returns {JSX.Element} empty JSX element.
 */
export const DesignLibraryVariantGenerationEvents = ({
  designLibraryStatus,
  component,
  importMap,
  componentInitError,
  generatedStyles,
  updateComponentAction = emptyUpdateComponentAction,
  previewComponentAction = emptyPreviewComponentAction,
}: DesignLibraryVariantGenerationEventsProps) => {
  const lastPreviewCacheRef = useRef<{ id: string; token: string } | undefined>(undefined);

  useEffect(() => {
    if (!component?.uid) return;

    postToDesignLibrary(getDesignLibraryStatusEvent(designLibraryStatus, component.uid, true));

    const unsubUpdate = addComponentUpdateHandler(component, (rendering) => {
      updateComponentAction({
        uid: rendering.uid!,
        rendering,
        cache: lastPreviewCacheRef.current,
      });
    });

    const unsubPreview = addServerComponentPreviewHandler((eventArgs) => {
      const cache = eventArgs?.message?.cache;
      if (cache?.id && cache?.token) {
        lastPreviewCacheRef.current = { id: cache.id, token: cache.token };
      }
      previewComponentAction(
        {
          uid: component.uid!,
          args: eventArgs,
        },
        component
      );
    });

    if (componentInitError) {
      // an error occurred during initialization of the component on the server side
      sendErrorEvent(component.uid, componentInitError.message, componentInitError.type);
    } else {
      const importMapEvent = getDesignLibraryImportMapEvent(component.uid, importMap!);
      postToDesignLibrary(importMapEvent);

      const propsEvent = getDesignLibraryComponentPropsEvent(
        component.uid,
        component.fields,
        component.params
      );
      postToDesignLibrary(propsEvent);

      if (generatedStyles) {
        // the generated component has custom styles, so add the css in style element and add it to document head
        addStyleElement(generatedStyles);
      }
    }

    return () => {
      unsubUpdate && unsubUpdate();
      unsubPreview && unsubPreview();
    };
  }, [
    component,
    designLibraryStatus,
    importMap,
    componentInitError,
    generatedStyles,
    updateComponentAction,
    previewComponentAction,
  ]);

  return <></>;
};
