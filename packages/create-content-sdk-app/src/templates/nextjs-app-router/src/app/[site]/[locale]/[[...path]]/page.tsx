import { isDesignLibraryPreviewData } from '@sitecore-content-sdk/nextjs/editing';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { draftMode, headers as nextHeaders } from 'next/headers';
import { Metadata } from 'next';
import { getPageMetadata } from '@sitecore-content-sdk/nextjs';
<% if (prerender === 'SSG') { -%>
import { SiteInfo } from '@sitecore-content-sdk/nextjs';
import sites from '.sitecore/sites.json';
import { routing } from 'src/i18n/routing';
import scConfig from 'sitecore.config';
<% } -%>
import client from 'src/lib/sitecore-client';
import Layout from 'src/Layout';
import Providers from 'src/Providers';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

type PageProps = {
  params: Promise<{ site: string; locale: string; path?: string[]; [key: string]: string | string[] | undefined }>;
};

// Fetches the page data from Sitecore. In draft mode (editing/preview) it uses the preview page.
// Wrapped in React cache() so Page and generateMetadata share a single request.
// The path is passed as a string so the cache key is stable.
const getPageData = cache(async (site: string, locale: string, pathKey: string) => {
  const draft = await draftMode();

  let page;
  if (draft.isEnabled) {
    const headers = await nextHeaders();
    const previewData = client.getPreviewData(headers);

    if (isDesignLibraryPreviewData(previewData)) {
      page = await client.getDesignLibraryData(previewData);
    } else {
      page = await client.getPreview(previewData);
    }
  } else {
    page = await client.getPage(pathKey ? pathKey.split('/') : [], { site, locale });
  }

  return page;
});

export default async function Page({ params }: PageProps) {
  const { site, locale, path } = await params;

  // Set site and locale to be available in src/i18n/request.ts for fetching the dictionary
  setRequestLocale(`${site}_${locale}`);

  // Fetch the page data from Sitecore
  const page = await getPageData(site, locale, (path ?? []).join('/'));

  // If the page is not found, return a 404
  if (!page) {
    notFound();
  }

  return (
    <NextIntlClientProvider>
      <Providers page={page}>
        <Layout page={page} />
      </Providers>
    </NextIntlClientProvider>
  );
}

<% if (prerender === 'SSG') { -%>
// This function gets called at build and export time to determine
// pages for SSG ("paths", as tokenized array).
export const generateStaticParams = async () => {
  if (process.env.NODE_ENV !== 'development' && scConfig.generateStaticPaths) {
    return await client.getAppRouterStaticParams(
      sites.map((site: SiteInfo) => site.name),
      routing.locales.slice()
    );
  }
  return [];
};
<% } -%>
// Metadata fields for the page. Uses the same cached call as the page render,
// so in editing the title matches the rendered (preview) page.
export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { path, site, locale } = await params;

  const page = await getPageData(site, locale, (path ?? []).join('/'));

  return getPageMetadata(page?.layout.sitecore.route);
};
