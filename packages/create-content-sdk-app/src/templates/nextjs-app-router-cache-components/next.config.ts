import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // Enable Cache Components (`use cache`, `cacheTag`) in Next.js App Router.
  cacheComponents: true,
  // Partial Prefetching is off for now.
  // It makes links prefetch only the page shell: the parts of a route that are the same for every URL.
  // Here the header, content and footer are all loaded from Sitecore per URL, so the shell is almost empty
  // and visitors would wait for the page content after each click.
  // It can also make the first visit to a missing page return 200 instead of 404.
  // Next.js plans to always enable it, and remove this option, in the next major version.
  partialPrefetching: false,

  // use this configuration to ensure that only images from the whitelisted domains
  // can be served from the Next.js Image Optimization API
  // see https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'edge*.**',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'xmc-*.**',
        port: '',
      },
    ],
  },
  // use this configuration to serve the sitemap.xml, robots.txt and llms.txt files from the API route handlers
  rewrites: async () => {
    return [
      {
        source: '/sitemap:id([\\w-]{0,}).xml',
        destination: '/api/sitemap',
        locale: false,
      },
      {
        source: '/robots.txt',
        destination: '/api/robots',
        locale: false,
      },
      {
        source: '/llms.txt',
        destination: '/api/llms-txt',
        locale: false,
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
