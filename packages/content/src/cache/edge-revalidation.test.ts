import { expect } from 'chai';
import sinon from 'sinon';
import debug from '../debug';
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

    it('matches overlapping site names independently of input order', () => {
      for (const siteNames of [
        ['test', 'test-2'],
        ['test-2', 'test'],
      ]) {
        expect(
          resolveSitecoreDictionarySiteNameFromIdentifier(
            'test-2-1a1905a154414da3883fd9ca7074b128-value-en',
            siteNames
          )
        ).to.equal('test-2');
        expect(
          resolveSitecoreDictionarySiteNameFromIdentifier(
            'test-1a1905a154414da3883fd9ca7074b128-value-en',
            siteNames
          )
        ).to.equal('test');
      }
    });

    it('returns undefined for a blank identifier', () => {
      expect(resolveSitecoreDictionarySiteNameFromIdentifier('  ', ['test'])).to.equal(undefined);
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
    const sandbox = sinon.createSandbox();
    let revalidateStub: sinon.SinonStub;

    beforeEach(() => {
      revalidateStub = sandbox.stub(debug, 'revalidate');
    });

    afterEach(() => {
      sandbox.restore();
    });

    it('returns no tags when the body or updates are missing', () => {
      for (const body of [undefined, null, {}, { updates: [] }]) {
        expect(
          collectSitecoreTagsFromEdgeRevalidateRequestBody(body, { defaultLocale: 'en' })
        ).to.deep.equal([]);
      }
      expect(revalidateStub.called).to.equal(false);
    });

    it('skips item updates with missing or blank identifiers', () => {
      expect(
        collectSitecoreTagsFromEdgeRevalidateRequestBody(
          { updates: [{}, { identifier: '' }, { identifier: '  ' }] },
          { defaultLocale: 'en' }
        )
      ).to.deep.equal([]);
    });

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

    it('skips an unmatched Dictionary entry and logs the normalized identifier', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            {
              identifier: '  UNKNOWN-SITE-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb  ',
              entity_definition: 'DictionaryEntry',
              entity_culture: 'en-GB',
            },
          ],
        },
        {
          defaultLocale: 'en',
          siteNames: ['iki-vercel-site'],
        }
      );
      expect(tags).to.deep.equal([]);
      expect(
        revalidateStub.calledOnceWithExactly(
          'sitecore revalidate: could not resolve site for Dictionary entry identifier %o, skipping',
          'unknown-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb'
        )
      ).to.equal(true);
    });

    it('skips and logs Dictionary entries with missing or blank identifiers', () => {
      expect(
        collectSitecoreTagsFromEdgeRevalidateRequestBody(
          {
            updates: [
              { entity_definition: 'DictionaryEntry' },
              { entity_definition: 'DictionaryEntry', identifier: '  ' },
            ],
          },
          { defaultLocale: 'en', siteNames: ['test'] }
        )
      ).to.deep.equal([]);
      expect(revalidateStub.callCount).to.equal(2);
      expect(
        revalidateStub.alwaysCalledWithExactly(
          'sitecore revalidate: could not resolve site for Dictionary entry identifier %o, skipping',
          ''
        )
      ).to.equal(true);
    });

    it('dedupes item and dictionary tags in first-seen order with overlapping site names', () => {
      const tags = collectSitecoreTagsFromEdgeRevalidateRequestBody(
        {
          updates: [
            { identifier: '{71B0BA07-1621-4254-AEE4-429B1A970C8B}', entity_culture: 'en' },
            {
              identifier: 'test-2-folder-first-en',
              entity_definition: 'DictionaryEntry',
              entity_culture: '  ',
            },
            { identifier: '71B0BA0716214254AEE4429B1A970C8B-MEDIA', entity_culture: ' EN ' },
            { identifier: 'test-2-folder-second-en', entity_definition: 'DictionaryEntry' },
            { identifier: 'test-folder-first-en', entity_definition: 'DictionaryEntry' },
          ],
        },
        { defaultLocale: 'en', siteNames: ['test', 'test-2'] }
      );
      expect(tags).to.deep.equal([
        'sc:item:71b0ba07-1621-4254-aee4-429b1a970c8b:en',
        'sc:dict:test-2:en',
        'sc:dict:test:en',
      ]);
      expect(revalidateStub.called).to.equal(false);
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
