/* eslint-disable jsdoc/require-jsdoc */
import { inspect } from 'util';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as sharedCache from '@sitecore-content-sdk/content/cache';
import {
  collectSitecoreTagsFromEdgeRevalidateRequestBody,
  extractSitecoreEdgeContentId,
  resolveConfiguredRevalidateSecret,
} from './index';
import debug from '../../debug';
import { createSitecoreRevalidateMiddleware } from './sitecore-revalidate-middleware';
import { createLoaderCache } from '../cache/loader-cache';
import { buildCacheKey } from '../cache/cache-key';
import { buildLoaderCacheTags } from '../cache/cache-tags';
import type { ExpressRequest, ExpressResponse } from './models';
import { makeLoaderContext, mockScParams } from '../../testing/loader-spec-helpers';

function createMockRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  } as unknown as ExpressResponse & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

describe('public revalidation exports', () => {
  it('preserves the collector, identifier extractor, and secret resolver exports', () => {
    expect(collectSitecoreTagsFromEdgeRevalidateRequestBody).toBe(
      sharedCache.collectSitecoreTagsFromEdgeRevalidateRequestBody
    );
    expect(extractSitecoreEdgeContentId).toBe(sharedCache.extractSitecoreEdgeContentId);
    expect(resolveConfiguredRevalidateSecret).toBe(sharedCache.resolveConfiguredRevalidateSecret);
  });
});

describe('createSitecoreRevalidateMiddleware', () => {
  let cache: ReturnType<typeof createLoaderCache>;
  let cacheKey: string;
  const next = vi.fn();

  beforeEach(async () => {
    delete process.env.SITECORE_REVALIDATE_SECRET;
    next.mockClear();
    cache = createLoaderCache({ revalidate: 300 });
    const built = buildCacheKey(
      'page',
      makeLoaderContext({
        url: '/about',
        routeParams: { locale: 'en' },
        scParams: mockScParams({ siteName: 'demo' }),
      })
    );
    cacheKey = built.key;
    await cache.set(
      cacheKey,
      { title: 'About' },
      300,
      buildLoaderCacheTags('page', built.dimensions, cacheKey, {
        layout: { sitecore: { route: { itemId: '71B0BA0716214254AEE4429B1A970C8B' } } },
        locale: 'en',
        mode: {},
      })
    );
  });

  afterEach(() => {
    delete process.env.SITECORE_REVALIDATE_SECRET;
  });

  it('marks entries stale once for duplicate item updates in a publish webhook', async () => {
    const middleware = createSitecoreRevalidateMiddleware({ cache, defaultLocale: 'en' });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: {
          updates: [
            { identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' },
            { identifier: '71B0BA0716214254AEE4429B1A970C8B-media', entity_culture: 'en' },
          ],
        },
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect((await cache.get(cacheKey)).kind).toBe('stale');
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        revalidated: true,
        tagsCount: 1,
        marked: 1,
        invocation_id: null,
        continues: false,
        durationMs: expect.any(Number),
      })
    );
    const body = (res.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(body.tagsCount).toBeGreaterThan(0);
    expect(body.marked).toBeGreaterThan(0);
    expect(body.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('returns 401 when secret is configured but header mismatches', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const middleware = createSitecoreRevalidateMiddleware({ cache });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: {},
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(401);
  });

  describe('secret handling', () => {
    const webhookBody = {
      updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
    };

    function createRequest(headers: ExpressRequest['headers']): ExpressRequest {
      return {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers,
        body: webhookBody,
        query: {},
      } as ExpressRequest;
    }

    it('returns 401 when the header secret has a different length', async () => {
      process.env.SITECORE_REVALIDATE_SECRET = 'expected';
      const middleware = createSitecoreRevalidateMiddleware({ cache });
      const res = createMockRes();

      await middleware(createRequest({ 'x-revalidate-secret': 'expected-but-longer' }), res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized.' });
      expect((await cache.get(cacheKey)).kind).not.toBe('stale');
    });

    it('authorizes a matching secret', async () => {
      process.env.SITECORE_REVALIDATE_SECRET = 'expected';
      const middleware = createSitecoreRevalidateMiddleware({ cache });
      const res = createMockRes();

      await middleware(createRequest({ 'x-revalidate-secret': 'expected' }), res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect((await cache.get(cacheKey)).kind).toBe('stale');
    });

    it('uses the first value when the header is repeated', async () => {
      const middleware = createSitecoreRevalidateMiddleware({ cache, secret: 'expected' });
      const okRes = createMockRes();
      const rejectedRes = createMockRes();

      await middleware(
        createRequest({ 'x-revalidate-secret': ['wrong', 'expected'] }),
        rejectedRes,
        next
      );
      expect(rejectedRes.status).toHaveBeenCalledWith(401);

      await middleware(
        createRequest({ 'x-revalidate-secret': ['expected', 'wrong'] }),
        okRes,
        next
      );
      expect(okRes.status).toHaveBeenCalledWith(200);
    });

    it('skips the check when no secret is configured, even if a header is sent', async () => {
      const middleware = createSitecoreRevalidateMiddleware({ cache });
      const res = createMockRes();

      await middleware(createRequest({ 'x-revalidate-secret': 'anything' }), res, next);

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('does not write the sent or expected secret to the console or debug output', async () => {
      const expectedSecret = 'expected-secret-value';
      const sentSecret = 'sent-secret-value';
      const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
        vi.spyOn(console, method).mockImplementation(() => {})
      );
      const debugEditingSpy = vi.spyOn(debug, 'editing').mockImplementation(() => {});
      const middleware = createSitecoreRevalidateMiddleware({ cache, secret: expectedSecret });
      const rejectedRes = createMockRes();
      const authorizedRes = createMockRes();

      try {
        await middleware(createRequest({ 'x-revalidate-secret': sentSecret }), rejectedRes, next);
        await middleware(
          createRequest({ 'x-revalidate-secret': expectedSecret }),
          authorizedRes,
          next
        );

        expect(rejectedRes.status).toHaveBeenCalledWith(401);
        expect(authorizedRes.status).toHaveBeenCalledWith(200);
        const output = [debugEditingSpy, ...consoleSpies]
          .flatMap((spy) => spy.mock.calls)
          .map((args) => args.map((arg) => inspect(arg, { depth: null })).join(' '))
          .join('\n');
        expect(output).not.toContain(expectedSecret);
        expect(output).not.toContain(sentSecret);
        // the JSON responses must not echo the secrets either
        const responses = JSON.stringify([
          ...rejectedRes.json.mock.calls,
          ...authorizedRes.json.mock.calls,
        ]);
        expect(responses).not.toContain(expectedSecret);
        expect(responses).not.toContain(sentSecret);
      } finally {
        consoleSpies.forEach((spy) => spy.mockRestore());
        debugEditingSpy.mockRestore();
      }
    });
  });

  it('falls through non-POST requests', async () => {
    const middleware = createSitecoreRevalidateMiddleware({ cache });
    const res = createMockRes();

    await middleware(
      {
        method: 'GET',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: {},
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(next).toHaveBeenCalled();
  });

  it('returns 400 when request body is not a JSON object', async () => {
    const middleware = createSitecoreRevalidateMiddleware({ cache });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: ['not', 'an', 'object'],
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Request body must be a JSON object.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 400 when resolved tags are empty', async () => {
    const middleware = createSitecoreRevalidateMiddleware({ cache, defaultLocale: 'en' });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: { updates: [] },
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error:
        'Provide non-empty `updates` (with identifiers) that resolve to at least one cache tag.',
    });
  });

  it('does not mark dictionary entries stale on a call with no resolvable updates, even when sites is configured', async () => {
    const dictBuilt = buildCacheKey(
      'dictionary',
      makeLoaderContext({
        url: '/',
        routeParams: { locale: 'en' },
        scParams: mockScParams({ siteName: 'demo' }),
      })
    );
    const dictKey = dictBuilt.key;
    await cache.set(
      dictKey,
      { hello: 'world' },
      300,
      buildLoaderCacheTags('dictionary', dictBuilt.dimensions, dictKey)
    );

    const middleware = createSitecoreRevalidateMiddleware({
      cache,
      defaultLocale: 'en',
      sites: [{ name: 'demo', hostName: '*', language: 'en' }],
    });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: { invocation_id: 'dict-fanout', continues: true },
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    // No `updates` in the body resolves to zero tags, so this is now a 400 rather than a
    // blanket dictionary fan-out across every configured site.
    expect(res.status).toHaveBeenCalledWith(400);
    expect((await cache.get(dictKey)).kind).not.toBe('stale');
  });

  it("marks only the resolved site's dictionary entry stale on a Dictionary entry webhook", async () => {
    const dictBuilt = buildCacheKey(
      'dictionary',
      makeLoaderContext({
        url: '/',
        routeParams: { locale: 'en' },
        scParams: mockScParams({ siteName: 'demo' }),
      })
    );
    const dictKey = dictBuilt.key;
    await cache.set(
      dictKey,
      { hello: 'world' },
      300,
      buildLoaderCacheTags('dictionary', dictBuilt.dimensions, dictKey)
    );

    const middleware = createSitecoreRevalidateMiddleware({
      cache,
      defaultLocale: 'en',
      sites: [
        { name: 'demo', hostName: '*', language: 'en' },
        { name: 'other-site', hostName: '*', language: 'en' },
      ],
    });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: {
          invocation_id: 'dict-update',
          updates: [
            {
              identifier: 'demo-1a1905a154414da3883fd9ca7074b128-test 5555-en',
              entity_definition: 'DictionaryEntry',
              entity_culture: 'en',
            },
          ],
        },
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect((await cache.get(dictKey)).kind).toBe('stale');
    // The page entry (untouched by this Dictionary-only update) stays fresh.
    expect((await cache.get(cacheKey)).kind).not.toBe('stale');
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        revalidated: true,
        tagsCount: 1,
        marked: 1,
        invocation_id: 'dict-update',
      })
    );
  });

  it('returns 500 when cache.invalidate throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failingCache = {
      ...cache,
      invalidate: vi.fn().mockRejectedValue(new Error('invalidate failed')),
    };
    const middleware = createSitecoreRevalidateMiddleware({
      cache: failingCache,
      defaultLocale: 'en',
    });
    const res = createMockRes();

    await middleware(
      {
        method: 'POST',
        path: '/api/revalidate',
        url: '/api/revalidate',
        headers: {},
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
        query: {},
      } as ExpressRequest,
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal Server Error.' });
    errorSpy.mockRestore();
  });
});
