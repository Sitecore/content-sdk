import { GetServerSidePropsContext, GetStaticPropsContext } from 'next';
import { Page, SitecorePageProps } from '@sitecore-content-sdk/nextjs';
import components from '.sitecore/component-map';
import client from 'lib/sitecore-client';

/**
 * Builds the props of a Sitecore page (the page, its dictionary and component props). Shared by the
 * catch-all page and the per-request `_ssr` page.
 * @param {Page} page Sitecore page
 * @param {GetServerSidePropsContext | GetStaticPropsContext} context Next.js data fetching context
 * @returns {Promise<SitecorePageProps>} Page props
 */
export async function getSitecorePageProps(
  page: Page,
  context: GetServerSidePropsContext | GetStaticPropsContext
): Promise<SitecorePageProps> {
  return {
    page,
    dictionary: await client.getDictionary({ site: page.siteName, locale: page.locale }),
    componentProps: await client.getComponentData(page.layout, context, components),
  };
}
