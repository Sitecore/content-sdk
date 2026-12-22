'use client';
import React from 'react';
import { useSitecore } from './SitecoreProvider';
import {
  getContentSdkPagesClientData,
  getDesignLibraryScriptLink,
  PreviewHost,
} from '@sitecore-content-sdk/content/editing';
import { ThemePreviewEvents } from './ThemePreviewEvents';

/**
 * Renders client scripts and data for editing/preview mode for Pages.
 * Loads the Design Library script for Design Library and Design Studio preview.
 * All previews retain the theme live update listener.
 * @returns A JSX element containing the editing scripts or an empty fragment if not in editing/preview mode.
 * @public
 */
export const EditingScripts = () => {
  const {
    page: { mode, layout },
    api,
  } = useSitecore();

  const { clientData, clientScripts } = layout.sitecore.context;

  // Don't render anything if not in editing or preview mode
  if (mode.isNormal) {
    return <></>;
  }

  // Design Library and Design Studio preview both need the Design Library script.
  if (
    mode.isDesignLibrary ||
    (mode.isPreview && mode.previewHost === PreviewHost.DesignStudio)
  ) {
    // Add cache buster to the script URL (format hh-dd-mm-yyyy, UTC)
    const now = new Date();
    const hour = String(now.getUTCHours()).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const year = String(now.getUTCFullYear());
    const cacheTimestamp = `${hour}-${day}-${month}-${year}`;
    const scriptUrl = `${getDesignLibraryScriptLink(api?.edge?.edgeUrl)}?cb=${cacheTimestamp}`;
    return (
      <>
        <script src={scriptUrl} suppressHydrationWarning></script>
        <ThemePreviewEvents />
      </>
    );
  }

  // Regular Pages preview needs only the theme live update listener.
  if (mode.isPreview) {
    return <ThemePreviewEvents />;
  }

  const contentSdkClientData = { ...clientData, ...getContentSdkPagesClientData() };

  return (
    <>
      {clientScripts?.map((src, index) => (
        <script src={src} key={index} />
      ))}
      {Object.keys(contentSdkClientData).map((id) => (
        <script
          key={id}
          id={id}
          type="application/json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(contentSdkClientData[id]) }}
        />
      ))}
      <ThemePreviewEvents />
    </>
  );
};
