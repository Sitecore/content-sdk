import { useEffect, JSX } from 'react';
import { SitecorePageProps } from '@sitecore-content-sdk/nextjs';
import { handleEditorFastRefresh } from '@sitecore-content-sdk/nextjs/utils';
import NotFound from 'src/NotFound';
import Layout from 'src/Layout';
import Providers from 'src/Providers';

/**
 * Renders a Sitecore page. Shared by the catch-all page and the per-request `_ssr` page so both
 * render the same way; the pages only differ in how they get their props.
 */
const SitecorePage = ({ page, notFound, componentProps }: SitecorePageProps): JSX.Element => {
  useEffect(() => {
    // Since Sitecore Editor does not support Fast Refresh, need to refresh editor chromes after Fast Refresh finished
    handleEditorFastRefresh();
  }, []);

  if (notFound || !page) {
    // Shouldn't hit this (as long as 'notFound' is being returned below), but just to be safe
    return <NotFound />;
  }

  return (
    <Providers componentProps={componentProps} page={page}>
      <Layout page={page} />
    </Providers>
  );
};

export default SitecorePage;
