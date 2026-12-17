import { expect } from 'chai';
import sinon from 'sinon';
import proxyquire from 'proxyquire';
import { expectSecretsNotLogged } from '../tests/debug-output';
const proxyquireNoCallThru = proxyquire.noCallThru();

describe('createSitecoreRevalidateRouteHandler', () => {
  const sandbox = sinon.createSandbox();
  let revalidateTagStub: sinon.SinonStub;
  let debugRevalidateStub: sinon.SinonStub;
  let nextResponseJsonStub: sinon.SinonStub;
  let module: {
    createSitecoreRevalidateRouteHandler: typeof import('./sitecore-revalidate-route-handler').createSitecoreRevalidateRouteHandler;
  };

  const createReq = (params: { headers?: Record<string, string>; body?: unknown }) => {
    const { headers = {}, body = {} } = params;
    return {
      headers: new Headers(headers),
      json: async () => body,
    } as any;
  };

  beforeEach(() => {
    revalidateTagStub = sandbox.stub();
    debugRevalidateStub = sandbox.stub();
    nextResponseJsonStub = sandbox
      .stub()
      .callsFake((body: unknown, init?: { status?: number }) => ({
        status: init?.status ?? 200,
        body,
      }));

    module = proxyquireNoCallThru('./sitecore-revalidate-route-handler', {
      '../debug': {
        __esModule: true,
        default: {
          revalidate: debugRevalidateStub,
        },
      },
      'next/cache': { revalidateTag: revalidateTagStub },
      'next/server': { NextRequest: class {}, NextResponse: { json: nextResponseJsonStub } },
    });
  });

  afterEach(() => {
    sandbox.restore();
    delete process.env.SITECORE_REVALIDATE_SECRET;
  });

  it('should revalidate without auth when secret is not configured', async () => {
    const handler = module.createSitecoreRevalidateRouteHandler({ defaultLocale: 'en' });
    const res = await handler.POST(
      createReq({
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(200);
    expect(revalidateTagStub.calledOnce).to.equal(true);
  });

  it('should treat whitespace-only env secret as unset and skip auth', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = '   ';
    const handler = module.createSitecoreRevalidateRouteHandler({ defaultLocale: 'en' });
    const res = await handler.POST(
      createReq({
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(200);
    expect(revalidateTagStub.calledOnce).to.equal(true);
  });

  it('should return 401 when secret is configured but header is missing', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler();
    const res = await handler.POST(
      createReq({
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(401);
    expect(revalidateTagStub.called).to.equal(false);
  });

  it('should return 401 when secret is configured but header does not match', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler();
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'wrong' },
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(401);
    expect(revalidateTagStub.called).to.equal(false);
  });

  it('should return 401 when the header secret has a different length', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler();
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'expected-but-longer' },
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(401);
    expect(revalidateTagStub.called).to.equal(false);
  });

  it('should not log the sent or expected secret when the secret does not match', async () => {
    const expectedSecret = 'expected-secret-should-not-be-logged';
    const sentSecret = 'sent-secret-should-not-be-logged';
    process.env.SITECORE_REVALIDATE_SECRET = expectedSecret;
    const handler = module.createSitecoreRevalidateRouteHandler();

    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': sentSecret },
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(401);
    expectSecretsNotLogged(debugRevalidateStub, [sentSecret, expectedSecret]);
  });

  it('should not log the secret for an authorized request', async () => {
    const expectedSecret = 'expected-secret-should-not-be-logged';
    process.env.SITECORE_REVALIDATE_SECRET = expectedSecret;
    const handler = module.createSitecoreRevalidateRouteHandler({ defaultLocale: 'en' });

    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': expectedSecret },
        body: {
          updates: [{ identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' }],
        },
      })
    );

    expect(res.status).to.equal(200);
    expectSecretsNotLogged(debugRevalidateStub, [expectedSecret]);
  });

  it('should return 400 when body is not a JSON object', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 's';
    const handler = module.createSitecoreRevalidateRouteHandler();
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 's' },
        body: [],
      })
    );

    expect(res.status).to.equal(400);
    expect(revalidateTagStub.called).to.equal(false);
  });

  it('should revalidate duplicate webhook updates once and echo invocation metadata', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler({ defaultLocale: 'en' });
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'expected' },
        body: {
          invocation_id: 'inv-1',
          continues: true,
          updates: [
            {
              identifier: '71B0BA0716214254AEE4429B1A970C8B-media',
              entity_culture: 'en',
            },
            { identifier: '71B0BA0716214254AEE4429B1A970C8B', entity_culture: 'en' },
          ],
        },
      })
    );

    expect(res.status).to.equal(200);
    expect(revalidateTagStub.calledOnce).to.equal(true);
    expect(res.body).to.deep.include({
      revalidated: true,
      tagsCount: 1,
      invocation_id: 'inv-1',
      continues: true,
    });
  });

  it('should not touch dictionary tags for a non-dictionary update, even when sites is configured', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler({
      defaultLocale: 'en',
      sites: [{ name: 'new-testing-site-mn', hostName: 'localhost', language: 'en' }],
    });
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'expected' },
        body: {
          updates: [
            {
              identifier: '71B0BA0716214254AEE4429B1A970C8B',
              entity_culture: 'en',
            },
          ],
        },
      })
    );

    expect(res.status).to.equal(200);
    expect(revalidateTagStub.calledOnce).to.equal(true);
    expect(revalidateTagStub.firstCall.args[0]).to.equal(
      'sc:item:71b0ba07-1621-4254-aee4-429b1a970c8b:en'
    );
  });

  it("should resolve a Dictionary entry update to that site's dictionary tag only", async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler({
      defaultLocale: 'en',
      sites: [
        { name: 'new-testing-site-mn', hostName: 'localhost', language: 'en' },
        { name: 'other-site', hostName: 'localhost', language: 'en' },
      ],
    });
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'expected' },
        body: {
          updates: [
            {
              identifier: 'new-testing-site-mn-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
              entity_definition: 'DictionaryEntry',
              operation: 'Update',
              entity_culture: 'en-GB',
            },
          ],
        },
      })
    );

    expect(res.status).to.equal(200);
    expect(revalidateTagStub.calledOnce).to.equal(true);
    expect(revalidateTagStub.firstCall.args[0]).to.equal('sc:dict:new-testing-site-mn:en-gb');
  });

  it('should skip a Dictionary entry update when no configured site matches the identifier', async () => {
    process.env.SITECORE_REVALIDATE_SECRET = 'expected';
    const handler = module.createSitecoreRevalidateRouteHandler({
      defaultLocale: 'en',
      sites: [{ name: 'new-testing-site-mn', hostName: 'localhost', language: 'en' }],
    });
    const res = await handler.POST(
      createReq({
        headers: { 'x-revalidate-secret': 'expected' },
        body: {
          updates: [
            {
              identifier: 'unknown-site-1a1905a154414da3883fd9ca7074b128-test 5555-en-gb',
              entity_definition: 'DictionaryEntry',
              entity_culture: 'en-GB',
            },
          ],
        },
      })
    );

    expect(res.status).to.equal(400);
    expect(revalidateTagStub.called).to.equal(false);
  });
});
