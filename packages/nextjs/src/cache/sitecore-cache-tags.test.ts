import { expect } from 'chai';
import {
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
  buildSitecoreItemCacheTag as sharedBuildSitecoreItemCacheTag,
  buildSitecoreDictionaryCacheTag as sharedBuildSitecoreDictionaryCacheTag,
} from '@sitecore-content-sdk/content/cache';
import { buildSitecoreItemCacheTag, buildSitecoreDictionaryCacheTag } from '../index';
import { buildSitecoreRouteCacheTag } from './sitecore-cache-tags';

describe('sitecore-cache-tags', () => {
  it('preserves the public item and dictionary cache tag builder exports', () => {
    expect(buildSitecoreItemCacheTag).to.equal(sharedBuildSitecoreItemCacheTag);
    expect(buildSitecoreDictionaryCacheTag).to.equal(sharedBuildSitecoreDictionaryCacheTag);
  });

  describe('buildSitecoreRouteCacheTag', () => {
    it('builds home path key when segments omitted', () => {
      expect(buildSitecoreRouteCacheTag({ site: 'Website', locale: 'en-US' })).to.equal(
        `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:route:website:en-us:_`
      );
    });

    it('joins path segments', () => {
      expect(
        buildSitecoreRouteCacheTag({
          site: 'Website',
          locale: 'en-US',
          pathSegments: ['About', 'Team'],
        })
      ).to.equal(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:route:website:en-us:about/team`);
    });
  });
});
