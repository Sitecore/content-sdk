import { ErrorPage, getCachedPageParams } from '@sitecore-content-sdk/nextjs';
import { getSitecoreErrorPage } from 'lib/cache/get-sitecore-error-page';
import scConfig from 'sitecore.config';
import { isBuildValidationSite } from 'src/lib/sitecore-build-validation';
import NotFoundContent from 'src/NotFoundContent';
import { setRequestLocale } from 'next-intl/server';

export default async function NotFound() {
  const { site, locale } = getCachedPageParams();
  const resolvedSite = (site || scConfig.defaultSite)?.trim();
  const resolvedLocale = locale || scConfig.defaultLanguage;

  if (!resolvedSite || isBuildValidationSite(resolvedSite)) {
    return <NotFoundContent page={null} />;
  }

  const page = await getSitecoreErrorPage({
    site: resolvedSite,
    locale: resolvedLocale,
    code: ErrorPage.NotFound,
  });

  // Set site and locale for next-intl dictionary resolution in src/i18n/request.ts.
  // Called after the cached error-page fetch so the locale is resolved from route params, not a Dynamic API.
  setRequestLocale(`${resolvedSite}_${resolvedLocale}`);

  return <NotFoundContent page={page} />;
}
