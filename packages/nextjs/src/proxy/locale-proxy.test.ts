import chai from 'chai';
import chaiString from 'chai-string';
import sinonChai from 'sinon-chai';
import sinon, { spy } from 'sinon';
import nextjs, { NextRequest, NextResponse } from 'next/server';
import debug from '../debug';
import { LocaleProxy } from './locale-proxy';
import { EDITING_PARAMS_HEADER } from '../editing/constants';
import { PREVIEW_COOKIES } from '../editing/utils';
import { REWRITE_HEADER_NAME, LOCALE_HEADER_NAME } from './proxy';
import type { SuccessfulLocaleProxyExecution } from './locale-proxy';
import { isSuccessfulProxyExecution } from './utils';

chai.use(sinonChai);
const expect = chai.use(chaiString).expect;

const defaultConfig = {
  sites: [],
  enabled: true,
  useCookieResolution: () => false,
  defaultHostname: '',
};

const createProxy = (input: { [key: string]: any } = {}) => {
  const props = { ...defaultConfig, ...input.config };

  const proxy = new LocaleProxy({
    ...props,
  });

  return { proxy };
};

const createRequest = (props: any = {}) => {
  const req = {
    ...props,
    nextUrl: {
      pathname: '/styleguide',
      clone() {
        return Object.assign({}, req.nextUrl);
      },
      searchParams: {
        get(key) {
          return req.nextUrl.searchParams[key];
        },
        ...props.searchParams,
      },
      ...props.nextUrl,
    },
    headers: {
      get(key: string) {
        const headers = {
          host: 'foo.net',
          ...props.headerValues,
        };
        return headers[key];
      },
      ...props.headers,
    },
    cookies: {
      get(cookieName: string) {
        const cookies = { ...props.cookieValues };
        return { value: cookies[cookieName] };
      },
      ...props?.cookies,
      ...props.cookieValues,
    },
  } as NextRequest;

  return req;
};

const createResponse = (props: any = {}) => {
  const res = {
    cookies: {
      set(key, value, attributes) {
        res.cookies[key] = { value, ...attributes };
      },
    },
    headers: {},
    ...props,
  } as NextResponse;

  Object.defineProperties(res.headers, {
    set: {
      value: (key, value) => {
        res.headers[key] = value;
      },
      enumerable: false,
    },
    get: {
      value: (key) => res.headers[key],
    },
    forEach: {
      value: (cb) => {
        Object.keys(res.headers).forEach((key) => cb(res.headers[key], key, res.headers));
      },
      enumerable: false,
    },
  });

  return res;
};

describe('LocaleProxy', () => {
  const debugSpy = spy(debug, 'locale');
  const validateDebugLog = (message, ...params) => {
    expect(debugSpy.args.find((log) => log[0] === message)).to.deep.equal([message, ...params]);
  };

  beforeEach(() => {
    debugSpy.resetHistory();
  });

  it('should expose proxy name', () => {
    const { proxy } = createProxy();
    expect(proxy.name).to.equal('LocaleProxy');
  });

  describe('disabled / skip', () => {
    const res = createResponse();

    const test = async (pathname: string, proxy) => {
      const req = createRequest({
        nextUrl: {
          pathname,
        },
      });

      const finalRes = await proxy.handle(req, res);

      validateDebugLog('locale proxy start: %o', {
        pathname,
      });

      const message = 'skipped (locale proxy is disabled)';
      validateDebugLog(message);

      expect(finalRes).to.deep.equal(res);

      debugSpy.resetHistory();
    };

    it('default', async () => {
      const { proxy } = createProxy({ config: { locales: ['en'] } });

      await test('/src/image.png', proxy);
      await test('/api/layout/render', proxy);
      await test('/sitecore/render', proxy);
      await test('/_next/webpack', proxy);
    });

    it('should apply both default and custom rules when custom disabled function provided', async () => {
      const skip = (req: NextRequest) => req.nextUrl.pathname === '/crazypath/luna';

      const { proxy } = createProxy({
        config: { ...defaultConfig, skip, locales: ['en'] },
      });

      await test('/src/image.png', proxy);
      await test('/api/layout/render', proxy);
      await test('/sitecore/render', proxy);
      await test('/_next/webpack', proxy);
      await test('/crazypath/luna', proxy);
    });

    it('should not resolve the editing language for skipped requests', async () => {
      const { proxy } = createProxy({ config: { locales: ['en', 'da-DK'] } });

      const req = createRequest({
        nextUrl: {
          pathname: '/api/layout/render',
        },
        cookieValues: { [PREVIEW_COOKIES.PRERENDER_BYPASS]: 'bypass-token' },
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'da-DK', mode: 'edit' }),
        },
      });

      await proxy.handle(req, res);

      expect(debugSpy.args.find((log) => log[0] === 'using editing language: %s')).to.equal(
        undefined
      );
    });
  });

  describe('request passed', () => {
    const previewCookies = { [PREVIEW_COOKIES.PRERENDER_BYPASS]: 'bypass-token' };
    let nextRewriteStub = sinon.stub();

    afterEach(() => {
      nextRewriteStub.restore();
    });

    it('should set locale header if locale in path', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'de-DE'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/de-DE/about',
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      validateDebugLog('locale proxy start: %o', {
        pathname: '/de-DE/about',
      });

      validateDebugLog('locale proxy end, no rewrite: %o', {
        pathname: '/de-DE/about',
        locale: 'de-DE',
      });

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('de-DE');
    });

    it('should rewrite path and set locale header with default locale if locale not in path', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'de-DE'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      validateDebugLog('locale proxy start: %o', {
        pathname: '/about',
      });

      validateDebugLog('locale proxy end, with rewrite: %o', {
        pathname: '/about',
        locale: 'en',
        rewritePath: '/en/about',
      });

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('en');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/en/about');
    });

    it('should rewrite path and set locale header with default locale setting if locale not in path', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, defaultLanguage: 'de-DE', locales: ['en', 'de-DE'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      validateDebugLog('locale proxy start: %o', {
        pathname: '/about',
      });

      validateDebugLog('locale proxy end, with rewrite: %o', {
        pathname: '/about',
        locale: 'de-DE',
        rewritePath: '/de-DE/about',
      });

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('de-DE');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/de-DE/about');
    });

    it('should rewrite with the editing language when the path has no locale', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/',
        },
        cookieValues: previewCookies,
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'da-DK', mode: 'edit' }),
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('da-DK');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/da-DK');
    });

    it('should use the configured locale spelling when the editing language differs in case', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
        cookieValues: previewCookies,
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'da-dk', mode: 'edit' }),
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      validateDebugLog('using editing language: %s', 'da-DK');
      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('da-DK');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/da-DK/about');
    });

    it('should keep an editing language that is not a configured locale as is', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
        cookieValues: previewCookies,
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'fr-FR', mode: 'edit' }),
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('fr-FR');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/fr-FR/about');
    });

    it('should keep the path locale when it disagrees with the editing language', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/da-DK',
        },
        cookieValues: previewCookies,
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'en', mode: 'edit' }),
        },
      });

      const res = createResponse();

      const finalRes = await proxy.handle(req, res);

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('da-DK');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal(undefined);
    });

    it('should ignore the editing params header when the request is not in preview', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
        headerValues: {
          [EDITING_PARAMS_HEADER]: JSON.stringify({ language: 'da-DK', mode: 'edit' }),
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('en');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/en/about');
    });

    [
      { name: 'a path traversal value', header: { language: '../x', mode: 'edit' } },
      { name: 'a value with a space', header: { language: 'zh CN', mode: 'edit' } },
      { name: 'a value with an underscore', header: { language: 'zh_CN', mode: 'edit' } },
      { name: 'a numeric value', header: { language: 123, mode: 'edit' } },
      { name: 'a null value', header: { language: null, mode: 'edit' } },
      { name: 'no language', header: { mode: 'edit' } },
    ].forEach(({ name, header }) => {
      it(`should fall back to the default language when the editing language is ${name}`, async () => {
        const { proxy } = createProxy({
          config: { ...defaultConfig, locales: ['en', 'zh-CN'] },
        });

        const req = createRequest({
          nextUrl: {
            pathname: '/about',
          },
          cookieValues: previewCookies,
          headerValues: {
            [EDITING_PARAMS_HEADER]: JSON.stringify(header),
          },
        });

        const res = createResponse();

        nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

        const finalRes = await proxy.handle(req, res);

        expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('en');
        expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/en/about');
      });
    });

    it('should fall back to the default language when the editing params header is not usable', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'da-DK'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
        cookieValues: previewCookies,
        headerValues: {
          [EDITING_PARAMS_HEADER]: '{',
        },
      });

      const res = createResponse();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      const finalRes = await proxy.handle(req, res);

      expect(finalRes.headers.get(LOCALE_HEADER_NAME)).to.equal('en');
      expect(finalRes.headers.get(REWRITE_HEADER_NAME)).to.equal('/en/about');
    });
  });

  describe('execution context', () => {
    let nextRewriteStub = sinon.stub();

    afterEach(() => {
      nextRewriteStub.restore();
    });

    it('should record successful execution with rewrite in context', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'de-DE'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
      });
      const res = createResponse();
      const context = new Map();

      nextRewriteStub = sinon.stub(nextjs.NextResponse, 'rewrite').returns(res);

      await proxy.handle(req, res, context);

      const info = context.get('LocaleProxy');
      expect(isSuccessfulProxyExecution<SuccessfulLocaleProxyExecution>(info)).to.equal(true);
      expect(info).to.deep.equal({
        executedSuccessfully: true,
        error: null,
        rewrote: true,
        locale: 'en',
      });
    });

    it('should record successful execution without rewrite in context', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en', 'de-DE'] },
      });

      const req = createRequest({
        nextUrl: {
          pathname: '/de-DE/about',
        },
      });
      const res = createResponse();
      const context = new Map();

      await proxy.handle(req, res, context);

      const info = context.get('LocaleProxy');
      expect(isSuccessfulProxyExecution<SuccessfulLocaleProxyExecution>(info)).to.equal(true);
      expect(info).to.deep.equal({
        executedSuccessfully: true,
        error: null,
        rewrote: false,
        locale: 'de-DE',
      });
    });

    it('should record failed execution in context when context is provided', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en'] },
      });
      const error = new Error('rewrite failed');
      const context = new Map();
      const errorSpy = spy(console, 'log');

      sinon.stub(proxy as LocaleProxy & { rewrite: () => never }, 'rewrite').throws(error);

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
      });
      const res = createResponse();

      const finalRes = await proxy.handle(req, res, context);

      expect(context.get('LocaleProxy')).to.deep.equal({
        executedSuccessfully: false,
        error,
      });
      expect(finalRes).to.equal(res);

      errorSpy.restore();
    });

    it('should return response when execution fails and context is not provided', async () => {
      const { proxy } = createProxy({
        config: { ...defaultConfig, locales: ['en'] },
      });
      const error = new Error('rewrite failed without context');
      const errorSpy = spy(console, 'log');

      sinon.stub(proxy as LocaleProxy & { rewrite: () => never }, 'rewrite').throws(error);

      const req = createRequest({
        nextUrl: {
          pathname: '/about',
        },
      });
      const res = createResponse();

      const finalRes = await proxy.handle(req, res);

      expect(finalRes).to.equal(res);

      errorSpy.restore();
    });
  });
});
