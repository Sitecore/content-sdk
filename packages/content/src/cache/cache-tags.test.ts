import { expect } from 'chai';
import type { RouteData } from '../layout/models';
import {
  buildSitecoreDictionaryCacheTag,
  buildSitecoreItemCacheTag,
  buildSitecoreItemCacheTagFromRouteData,
  dedupeSitecoreCacheTags,
  normalizeSitecoreItemIdForCacheTag,
  sanitizeSitecoreCacheTagSegment,
  SITECORE_CONTENT_CACHE_TAG_PREFIX,
} from './cache-tags';

describe('sitecore cache tags', () => {
  describe('sanitizeSitecoreCacheTagSegment', () => {
    it('lowercases and replaces reserved characters', () => {
      expect(sanitizeSitecoreCacheTagSegment('  MySite  ')).to.equal('mysite');
      expect(sanitizeSitecoreCacheTagSegment('a/b:c')).to.equal('a_b_c');
      expect(sanitizeSitecoreCacheTagSegment('x y\tz')).to.equal('x_y_z');
    });
  });

  describe('normalizeSitecoreItemIdForCacheTag', () => {
    it('strips braces and lowercases hyphenated GUIDs', () => {
      expect(normalizeSitecoreItemIdForCacheTag('{52961EEA-BAFD-5287-A532-A72E36BD8A36}')).to.equal(
        '52961eea-bafd-5287-a532-a72e36bd8a36'
      );
    });

    it('hyphenates unhyphenated Experience Edge identifiers', () => {
      expect(normalizeSitecoreItemIdForCacheTag('6CA225DB4DE84048BCC161B13027B63A')).to.equal(
        '6ca225db-4de8-4048-bcc1-61b13027b63a'
      );
    });

    it('leaves non-GUID identifiers after brace strip and lowercase', () => {
      expect(normalizeSitecoreItemIdForCacheTag(' {ABC-123} ')).to.equal('abc-123');
    });
  });

  describe('buildSitecoreItemCacheTag', () => {
    it('normalizes id and locale', () => {
      expect(
        buildSitecoreItemCacheTag({
          itemId: '{52961EEA-BAFD-5287-A532-A72E36BD8A36}',
          locale: 'en-US',
        })
      ).to.equal(
        `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:item:52961eea-bafd-5287-a532-a72e36bd8a36:en-us`
      );
    });

    it('matches Edge webhook identifiers and mixed-case locales to the same tag', () => {
      expect(
        buildSitecoreItemCacheTag({
          itemId: '{6CA225DB-4DE8-4048-BCC1-61B13027B63A}',
          locale: 'ja-jp',
        })
      ).to.equal(
        buildSitecoreItemCacheTag({
          itemId: '6CA225DB4DE84048BCC161B13027B63A',
          locale: 'ja-JP',
        })
      );
    });
  });

  describe('buildSitecoreDictionaryCacheTag', () => {
    it('sanitizes site and locale segments', () => {
      expect(buildSitecoreDictionaryCacheTag({ site: 'Demo Site', locale: 'en US' })).to.equal(
        `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:dict:demo_site:en_us`
      );
    });
  });

  describe('buildSitecoreItemCacheTagFromRouteData', () => {
    it('returns null when route has no itemId', () => {
      expect(buildSitecoreItemCacheTagFromRouteData(undefined, 'en-US')).to.equal(null);
      expect(buildSitecoreItemCacheTagFromRouteData(null, 'en')).to.equal(null);
      expect(
        buildSitecoreItemCacheTagFromRouteData({ placeholders: {} } as RouteData, 'en-US')
      ).to.equal(null);
    });

    it('uses route language when present', () => {
      expect(
        buildSitecoreItemCacheTagFromRouteData(
          {
            itemId: '{52961EEA-BAFD-5287-A532-A72E36BD8A36}',
            itemLanguage: 'de-DE',
          } as RouteData,
          'en-US'
        )
      ).to.equal(
        `${SITECORE_CONTENT_CACHE_TAG_PREFIX}:item:52961eea-bafd-5287-a532-a72e36bd8a36:de-de`
      );
    });

    it('falls back to the provided locale when route language is absent', () => {
      expect(
        buildSitecoreItemCacheTagFromRouteData({ itemId: 'item-1' } as RouteData, 'fr-CA')
      ).to.equal(`${SITECORE_CONTENT_CACHE_TAG_PREFIX}:item:item-1:fr-ca`);
    });

    it('ignores route.itemVersion', () => {
      expect(
        buildSitecoreItemCacheTagFromRouteData(
          {
            itemId: '{A1111111-1111-1111-1111-111111111111}',
            itemLanguage: 'fr-FR',
            itemVersion: 2,
            placeholders: {},
          } as RouteData,
          'en-US'
        )
      ).to.equal('sc:item:a1111111-1111-1111-1111-111111111111:fr-fr');
    });

    it('falls back to the provided locale and hyphenates unhyphenated item ids', () => {
      expect(
        buildSitecoreItemCacheTagFromRouteData(
          { itemId: 'a1111111111111111111111111111111', placeholders: {} } as RouteData,
          'en-US'
        )
      ).to.equal('sc:item:a1111111-1111-1111-1111-111111111111:en-us');
    });
  });

  describe('dedupeSitecoreCacheTags', () => {
    it('preserves first-seen order and removes duplicates', () => {
      expect(dedupeSitecoreCacheTags(['a', 'b', 'a', 'c', 'b'])).to.deep.equal(['a', 'b', 'c']);
    });
  });
});
