import { Page } from '@sitecore-content-sdk/nextjs';
import { NextIntlClientProvider } from 'next-intl';
import Layout from 'src/Layout';
import Providers from 'src/Providers';

/**
 * Renders a Sitecore page. Shared by the catch-all route and the per-request `_ssr` route so both
 * render the same way; the routes only differ in how they get the page.
 */
export default function SitecorePage({ page }: { page: Page }) {
  return (
    <NextIntlClientProvider>
      <Providers page={page}>
        <Layout page={page} />
      </Providers>
    </NextIntlClientProvider>
  );
}
