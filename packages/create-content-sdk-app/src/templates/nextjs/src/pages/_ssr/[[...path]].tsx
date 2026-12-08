import { GetServerSideProps } from 'next';
import { getPersonalizeTokens } from '@sitecore-content-sdk/nextjs';
import { extractPath } from '@sitecore-content-sdk/nextjs/utils';
import client from 'lib/sitecore-client';
import { getSitecorePageProps } from 'lib/sitecore-page-props';
import SitecorePage from 'src/SitecorePage';

// PersonalizeProxy rewrites requests that carry dynamic content tokens (visitor values from
// Personalize) to this route, so they render per request. Every other request is served by ../[[...path]].tsx.
export default SitecorePage;

export const getServerSideProps: GetServerSideProps = async (context) => {
  const page = await client.getPage(extractPath(context), {
    locale: context.locale,
    tokens: getPersonalizeTokens(context.req.headers),
  });
  if (!page) {
    return { notFound: true };
  }

  return { props: await getSitecorePageProps(page, context) };
};
