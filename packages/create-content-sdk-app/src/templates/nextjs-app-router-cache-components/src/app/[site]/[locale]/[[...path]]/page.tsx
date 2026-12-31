import { isDesignLibraryPreviewData } from '@sitecore-content-sdk/nextjs/editing';
import { ErrorPage, setCachedPageParams, getPageMetadata } from '@sitecore-content-sdk/nextjs';
import { cache, Suspense } from 'react';
import { notFound } from 'next/navigation';
import { draftMode, headers as nextHeaders } from 'next/headers';
import { Metadata } from 'next';
<% if (prerender === 'SSG') { -%>
import { SiteInfo } from '@sitecore-content-sdk/nextjs';
import sites from '.sitecore/sites.json';
import { routing } from 'src/i18n/routing';
import scConfig from 'sitecore.config';
<% } -%>
import client from 'src/lib/sitecore-client';
import { getSitecorePage } from 'src/lib/cache/get-sitecore-page';
import { getSitecoreErrorPage } from 'src/lib/cache/get-sitecore-error-page';
import { BUILD_VALIDATION_SITE, isBuildValidationSite } from 'src/lib/sitecore-build-validation';
import Layout from 'src/Layout';
import NotFoundContent from 'src/NotFoundContent';
import Providers from 'src/Providers';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

type PageProps = {
  params: Promise<{ site: string; locale: string; path?: string[]; [key: string]: string | string[] | undefined }>;
};

// Fetches the page data from Sitecore. In draft mode (editing/preview) it uses the preview page,
// otherwise the cached page. Wrapped in React cache() so Page and generateMetadata share a single
// request. The path is passed as a string so the cache key is stable.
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
    page = await getSitecorePage({ site, locale, path: pathKey ? pathKey.split('/') : [] });
  }

  return page;
});

async function NotFoundStatus(): Promise<React.ReactNode> {
  // Keep the throw in an async child so the authored fallback can render before Next handles the 404.
  notFound();
}

export default async function Page({ params }: PageProps) {
  const { site, locale, path } = await params;

  if (isBuildValidationSite(site)) {
    setCachedPageParams({ site, locale });
    notFound();
  }

  // Set site and locale to be available in src/i18n/request.ts for fetching the dictionary
  setRequestLocale(`${site}_${locale}`);

  // Draft/preview first so editing is not blocked by locale-dependent cached lookups.
  // LocaleProxy rewrites editing requests to the sc_lang segment when the path has none.
  const page = await getPageData(site, locale, (path ?? []).join('/'));

  // If the page is not found, return a 404
  if (!page) {
    setCachedPageParams({ site, locale });
    const notFoundPage = await getSitecoreErrorPage({ site, locale, code: ErrorPage.NotFound });

    return (
      <Suspense fallback={<NotFoundContent page={notFoundPage} />}>
        <NotFoundStatus />
      </Suspense>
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
  return [
    {
      site: BUILD_VALIDATION_SITE,
      locale: routing.defaultLocale || scConfig.defaultLanguage,
      path: [],
    },
  ];
};
<% } -%>
// Metadata fields for the page. Uses the same cached call as the page render, so the <title> matches the body.
export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { path, site, locale } = await params;

  if (isBuildValidationSite(site)) {
    return { title: 'Page' };
  }

  const page = await getPageData(site, locale, (path ?? []).join('/'));

  return getPageMetadata(page?.layout.sitecore.route);
};
