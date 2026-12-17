/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect } from 'vitest';
import {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  buildSitecoreItemCacheTag as sharedBuildSitecoreItemCacheTag,
} from '@sitecore-content-sdk/content/cache';
import { buildSitecoreItemCacheTag } from './index';
import {
  buildLoaderDictionaryCacheTag,
  buildSitecoreSiteCacheTag,
  buildSitecoreLocaleCacheTag,
  buildLoaderCacheTags,
} from './cache-tags';
import type { CacheKeyDimensions } from './models';

const pageDimensions: CacheKeyDimensions = {
  site: 'Demo Site',
  locale: 'en-US',
  variantId: 'default',
  loaderId: 'page',
  pathKey: 'about',
};

describe('public cache exports', () => {
  it('preserves the item cache tag builder export', () => {
    expect(buildSitecoreItemCacheTag).toBe(sharedBuildSitecoreItemCacheTag);
  });
});

describe('buildLoaderDictionaryCacheTag', () => {
  it('builds loader dictionary self-tag', () => {
    expect(buildLoaderDictionaryCacheTag({ site: 'demo', locale: 'en' })).toBe(
      `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:loader:dictionary:demo:en`
    );
  });
});

describe('buildSitecoreSiteCacheTag / buildSitecoreLocaleCacheTag', () => {
  it('sanitizes site and locale fan-out tags', () => {
    expect(buildSitecoreSiteCacheTag('My Site')).toBe(
      `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:site:my_site`
    );
    expect(buildSitecoreLocaleCacheTag('en US')).toBe(
      `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:locale:en_us`
    );
  });
});

describe('buildLoaderCacheTags', () => {
  const cacheKey = 'sc:loader:page:demo:en:default:about';

  it('includes site, locale, self-key, and custom tags', () => {
    const tags = buildLoaderCacheTags('footer', pageDimensions, cacheKey, undefined, [
      'custom:tag',
      cacheKey,
    ]);

    expect(tags).toContain(cacheKey);
    expect(tags).toContain(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:site:demo_site`);
    expect(tags).toContain(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:locale:en-us`);
    expect(tags).toContain('custom:tag');
    expect(tags.length).toBe(new Set(tags).size);
  });

  it('adds item tag for page loader when layout route has itemId', () => {
    const pageValue = {
      layout: {
        sitecore: {
          route: {
            itemId: '{ITEM-1}',
            itemLanguage: 'en',
          },
        },
      },
    };

    const tags = buildLoaderCacheTags('page', pageDimensions, cacheKey, pageValue);

    expect(tags).toContain(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:item:item-1:en`);
  });

  it('skips item tag for page loader when value is not a page shape', () => {
    const tags = buildLoaderCacheTags('page', pageDimensions, cacheKey, 'not-a-page');
    expect(tags.some((tag) => tag.includes(':item:'))).toBe(false);
  });

  it('adds dictionary tag for dictionary loader', () => {
    const dictDimensions: CacheKeyDimensions = {
      ...pageDimensions,
      loaderId: 'dictionary',
    };
    const dictKey = 'sc:loader:dictionary:demo:en';

    const tags = buildLoaderCacheTags('dictionary', dictDimensions, dictKey);

    expect(tags).toContain(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:dict:demo_site:en-us`);
  });
});
