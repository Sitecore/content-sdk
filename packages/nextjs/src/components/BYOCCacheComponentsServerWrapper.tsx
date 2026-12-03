import React, { Suspense } from 'react';
import { connection } from 'next/server';
import {
  BYOCServerWrapper,
  BYOCServerWrapperProps,
  hasBYOCDataSourceRequest,
} from '@sitecore-content-sdk/react';

const BYOCRequestTimeServerWrapper = async (props: BYOCServerWrapperProps) => {
  await connection();
  return <BYOCServerWrapper {...props} />;
};

/**
 * BYOC server component for Cache Components apps. Requires `cacheComponents: true`.
 * When `ComponentDataOverride` defines a data source with a `url`, the data is fetched at request time
 * and the component renders behind `<Suspense>`, so the rest of the page can be prerendered.
 * Otherwise (no data source or inline data) no request is made and the component is prerendered as usual.
 * @param {BYOCServerWrapperProps} props incoming props
 * @returns {React.JSX.Element} BYOC component, wrapped in Suspense when it fetches data
 * @public
 */
export const BYOCCacheComponentsServerWrapper = (
  props: BYOCServerWrapperProps
): React.JSX.Element =>
  hasBYOCDataSourceRequest(props.rendering?.params || {}) ? (
    <Suspense fallback={null}>
      <BYOCRequestTimeServerWrapper {...props} />
    </Suspense>
  ) : (
    <BYOCServerWrapper {...props} />
  );
