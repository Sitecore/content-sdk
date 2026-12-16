import { expect } from 'chai';
import {
  collectSitecoreTagsFromEdgeRevalidateRequestBody,
  extractSitecoreEdgeContentId,
  isSitecoreDictionaryEntryUpdate,
  resolveSitecoreDictionarySiteNameFromIdentifier,
} from './edge-revalidation';

describe('sitecore edge webhook revalidation', () => {
  describe('extractSitecoreEdgeContentId', () => {
    it('strips -media and -layout suffixes', () => {
      expect(extractSitecoreEdgeContentId('71B0BA0716214254AEE4429B1A970C8B-media')).to.equal(
        '71B0BA0716214254AEE4429B1A970C8B'
      );
      expect(extractSitecoreEdgeContentId('71B0BA0716214254AEE4429B1A970C8B-LAYOUT')).to.equal(
        '71B0BA0716214254AEE4429B1A970C8B'
      );
    });

    it('returns a trimmed base id', () => {
      expect(extractSitecoreEdgeContentId('  {abc}  ')).to.equal('{abc}');
    });

    it('returns empty for a non-string', () => {
      expect(extractSitecoreEdgeContentId(null as unknown as string)).to.equal('');
    });
  });

  describe('isSitecoreDictionaryEntryUpdate', () => {
    it('matches "DictionaryEntry" exactly', () => {
      expect(isSitecoreDictionaryEntryUpdate('DictionaryEntry')).to.equal(true);
    });

    it('returns false for other entity definitions, missing values, or a different casing', () => {
      expect(isSitecoreDictionaryEntryUpdate('Item')).to.equal(false);
      expect(isSitecoreDictionaryEntryUpdate(undefined)).to.equal(false);
      expect(isSitecoreDictionaryEntryUpdate('')).to.equal(false);
      expect(isSitecoreDictionaryEntryUpdate('dictionaryentry')).to.equal(false);
    });
  });

  describe('resolveSitecoreDictionarySiteNameFromIdentifier', () => {
    it('resolves the configured site name that prefixes the identifier', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'iki-vercel-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
          ['iki-vercel-site', 'other-site']
        )
      ).to.equal('iki-vercel-site');
    });

    it('prefers the longest matching site name', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'my-site-2-1a1905a154414da3883fd9ca7074b128-value-en',
          ['my-site', 'my-site-2']
        )
      ).to.equal('my-site-2');
    });

    it('returns undefined when no configured site name matches or siteNames is empty', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'unknown-site-1a1905a154414da3883fd9ca7074b128-value-en',
          ['iki-vercel-site']
        )
      ).to.equal(undefined);
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier('iki-vercel-site-abc-value-en', [])
      ).to.equal(undefined);
    });

    it('does not match a site name that is a prefix without a separating hyphen', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'test2-1a1905a154414da3883fd9ca7074b128-value-en',
          ['test', 'test2']
        )
      ).to.equal('test2');
      expect(resolveSitecoreDictionarySiteNameFromIdentifier('test', ['test'])).to.equal(undefined);
    });

    it('matches case-insensitively and returns the configured casing of the site name', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'TEST-SITE-1a1905a154414da3883fd9ca7074b128-value-en',
          ['Test-Site']
        )
      ).to.equal('Test-Site');
    });

    it('ignores a blank configured site name', () => {
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier(
          'iki-vercel-site-1a1905a154414da3883fd9ca7074b128-value-en',
          ['', '   ', 'iki-vercel-site']
        )
      ).to.equal('iki-vercel-site');
      expect(
        resolveSitecoreDictionarySiteNameFromIdentifier('anything-at-all', ['', '   '])
      ).to.equal(undefined);
    });
  });

  describe('collectSitecoreTagsFromEdgeRevalidateRequestBody', () => {
    it('maps updates to sc:item tags using entity_culture', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            {
              identifier: '71B0BA0716214254AEE4429B1A970C8B-media',
              entity_culture: 'en',
            },
          ],
        },
        { defaultLocale: 'en' }
      );
      expect(tags).to.deep.equal(['sc:item:71b0ba07-1621-4254-aee4-429b1a970c8b:en']);
    });

    it('uses defaultLocale when entity_culture is missing', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B' }],
        },
        { defaultLocale: 'da' }
      );
      expect(tags).to.deep.equal(['sc:item:71b0ba07-1621-4254-aee4-429b1a970c8b:da']);
    });

    it('lowercases entity_culture, hyphenates Edge identifiers, and dedupes', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            {
              identifier: 'A52F951407774085B2A2D9E9D76EBDC9',
              entity_definition: 'Item',
              entity_culture: 'ja-JP',
            },
            {
              identifier: '6CA225DB4DE84048BCC161B13027B63A-layout',
              entity_culture: 'ja-JP',
            },
            {
              identifier: '6CA225DB4DE84048BCC161B13027B63A',
              entity_culture: 'ja-JP',
            },
          ],
        },
        { defaultLocale: 'en' }
      );
      expect(tags).to.deep.equal([
        'sc:item:a52f9514-0777-4085-b2a2-d9e9d76ebdc9:ja-jp',
        'sc:item:6ca225db-4de8-4048-bcc1-61b13027b63a:ja-jp',
      ]);
    });

    it('maps a Dictionary entry update to sc:dict for the resolved site', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            {
              identifier: 'iki-vercel-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
              entity_definition: 'DictionaryEntry',
              entity_culture: 'en-GB',
            },
          ],
        },
        { defaultLocale: 'en', siteNames: ['iki-vercel-site'] }
      );
      expect(tags).to.deep.equal(['sc:dict:iki-vercel-site:en-gb']);
    });

    it('skips an unmatched Dictionary entry and reports the identifier', () => {
      const unresolved: string[] = [];
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            {
              identifier: 'unknown-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
              entity_definition: 'DictionaryEntry',
              entity_culture: 'en-GB',
            },
          ],
        },
        {
          defaultLocale: 'en',
          siteNames: ['iki-vercel-site'],
          onUnresolvedDictionarySite: (identifier) => unresolved.push(identifier),
        }
      );
      expect(tags).to.deep.equal([]);
      expect(unresolved).to.deep.equal([
        'unknown-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
      ]);
    });

    it('does not add a dictionary tag for a non-dictionary update', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
        { defaultLocale: 'en', siteNames: ['iki-vercel-site'] }
      );
      expect(tags).to.deep.equal(['sc:item:71b0ba07-1621-4254-aee4-429b1a970c8b:en']);
    });
  });
});
