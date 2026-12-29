import Link from 'next/link';
import type { Page } from '@sitecore-content-sdk/nextjs';
import Layout from 'src/Layout';
import Providers from 'src/Providers';
import { NextIntlClientProvider } from 'next-intl';

/**
 * Renders the Sitecore-authored not-found page or its static fallback.
 * @param {{ page: Page | null }} props The component props.
 * @param {Page | null} props.page Sitecore 404 page when available.
 */
export default function NotFoundContent(props: { page: Page | null }) {
  const { page } = props;

  if (!page) {
    return (
      <div style={{ padding: 10 }}>
        <h1>Page not found</h1>
        <p>This page does not exist.</p>
        <Link href="/">Go to the Home page</Link>
      </div>
    );
  }

  return (
    <NextIntlClientProvider>
      <Providers page={page}>
        <Layout page={page} />
      </Providers>
    </NextIntlClientProvider>
  );
}
