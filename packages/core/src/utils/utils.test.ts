/* eslint-disable no-unused-expressions */
import { expect, spy } from 'chai';
import { IncomingMessage, OutgoingMessage } from 'http';
import { isServer, resolveUrl } from '.';
import {
  enforceCors,
  getEnforcedCorsHeaders,
  getAllowedOriginsFromEnv,
  isAbsoluteUrl,
  isTimeoutError,
  isRegexOrUrl,
  isJavascriptUrl,
  areURLSearchParamsEqual,
  escapeNonSpecialQuestionMarks,
  mergeURLSearchParams,
} from './utils';

// must make TypeScript happy with `global` variable modification
interface CustomWindow {
  [key: string]: unknown;
  document: unknown;
}

interface Global {
  window: CustomWindow | undefined;
}

declare const global: Global;

describe('utils', () => {
  describe('isServer', () => {
    it('should return true when invoked on server', () => {
      expect(isServer()).to.be.true;
    });

    it('should return false when not invoked on server', () => {
      global.window = { document: {} };

      expect(isServer()).to.be.false;
    });

    after(() => {
      global.window = undefined;
    });
  });

  describe('resolveUrl', () => {
    const testData = [
      {
        test: 'should support querystring params',
        url: 'https://test.io',
        params: { foo: 'foo', bar: 1 },
        expected: 'https://test.io/?foo=foo&bar=1',
      },
      {
        test: 'should support empty querystring params',
        url: 'https://test.io',
        params: {},
        expected: 'https://test.io/',
      },
      {
        test: 'should support undefined querystring params',
        url: 'https://test.io',
        params: undefined,
        expected: 'https://test.io/',
      },
      {
        test: 'should support undefined querystring params',
        url: 'https://test.io',
        params: undefined,
        expected: 'https://test.io/',
      },
      {
        test: 'should support existing querystring params in url',
        url: 'https://test.io?foo=foo',
        params: { bar: 1 },
        expected: 'https://test.io/?foo=foo&bar=1',
      },
    ];

    testData.forEach(({ test, url, params, expected }) => {
      it(test, () => {
        const result = resolveUrl(url, params);
        expect(result).to.equal(expected);
      });
    });

    it('should throw an error when url is empty', () => {
      expect(() => resolveUrl('')).to.throw('url must be a non-empty string');
    });
  });

  describe('isAbsoluteUrl', () => {
    it('should match absolute urls', () => {
      expect(isAbsoluteUrl('http://foobar.com')).to.be.true;
      expect(isAbsoluteUrl('https://foobar.com')).to.be.true;
      expect(isAbsoluteUrl('file://foobar.com')).to.be.true;
      expect(isAbsoluteUrl('mailto:someone@example.com')).to.be.true;
      expect(isAbsoluteUrl('data:text/plain;base64,SGVsbG8sIFdvcmxkIQ%3D%3D')).to.be.true;
      expect(isAbsoluteUrl('//foobar.com')).to.be.false;
      expect(isAbsoluteUrl('/foo/bar')).to.be.false;
      expect(isAbsoluteUrl('foo/bar')).to.be.false;
      expect(isAbsoluteUrl('foo')).to.be.false;
    });
  });

  describe('isTimeoutError', () => {
    it('should return true when error is timeout error', () => {
      expect(isTimeoutError({ response: { status: 408 } })).to.be.true;
      expect(isTimeoutError({ name: 'AbortError' })).to.be.true;
    });
  });

  describe('getEnforcedCorsHeaders', () => {
    const mockOrigin = 'https://maybeallowed.com';
    const mockHeaders = {
      origin: mockOrigin,
    };

    it('should return headers if origin is found in allowedOrigins from JSS_ALLOWED_ORIGINS env variable', () => {
      process.env.JSS_ALLOWED_ORIGINS = mockOrigin;
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: mockHeaders,
      });
      expect(result).to.deep.equal({
        'Access-Control-Allow-Origin': mockOrigin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
      delete process.env.JSS_ALLOWED_ORIGINS;
    });

    it('should return truthly empty object when theres no origin header', () => {
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: {},
      });
      expect(result).to.deep.equal({});
    });

    it('should return headers if origin is found in allowedOrigins passed as argument', () => {
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: { origin: 'http://allowed.com' },
        allowedOrigins: ['http://allowed.com'],
      });
      expect(result).to.deep.equal({
        'Access-Control-Allow-Origin': 'http://allowed.com',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
    });

    it('should return empy if origin matches neither allowedOrigins from JSS_ALLOWED_ORIGINS env variable nor argument', () => {
      process.env.JSS_ALLOWED_ORIGINS = 'https://strictallowed.com, https://alsoallowed.com';
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: { origin: 'https://notallowed.com' },
        allowedOrigins: ['https://paramallowed.com'],
      });
      expect(result).to.be.null;
      delete process.env.JSS_ALLOWED_ORIGINS;
    });

    it('should return headers when origin matches a wildcard value from allowedOrigins', () => {
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: { origin: 'https://allowed.dev.com' },
        allowedOrigins: ['https://allowed.*.com'],
      });
      expect(result).to.deep.equal({
        'Access-Control-Allow-Origin': 'https://allowed.dev.com',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
    });

    it('should include additional headers for preflight OPTIONS request', () => {
      const result = getEnforcedCorsHeaders({
        requestMethod: 'OPTIONS',
        headers: { origin: mockOrigin },
        allowedOrigins: [mockOrigin],
      });
      expect(result).to.deep.equal({
        'Access-Control-Allow-Origin': mockOrigin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
    });

    it('should consider preset CORS header when provided', () => {
      const result = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: { origin: 'https://preallowed.com' },
        presetCorsHeader: 'https://preallowed.com',
      });
      expect(result).to.deep.equal({
        'Access-Control-Allow-Origin': 'https://preallowed.com',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
    });
    it('should handle two different types of headers', () => {
      // Test with IncomingHttpHeaders
      const incomingHeaders = {
        origin: 'http://allowed.com',
      };

      const result1 = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: incomingHeaders,
        allowedOrigins: ['http://allowed.com'],
      });

      expect(result1).to.deep.equal({
        'Access-Control-Allow-Origin': 'http://allowed.com',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });

      // Test with Headers
      const headers = new Headers();
      headers.set('origin', 'http://allowed.com');

      const result2 = getEnforcedCorsHeaders({
        requestMethod: 'GET',
        headers: headers,
        allowedOrigins: ['http://allowed.com'],
      });

      expect(result2).to.deep.equal({
        'Access-Control-Allow-Origin': 'http://allowed.com',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT, PATCH',
        'x-middleware-cache': 'no-cache',
        'Cache-Control': 'no-store, must-revalidate',
      });
    });
  });

  describe('enforceCors', () => {
    const mockOrigin = 'https://maybeallowed.com';
    const mockRequest = ({ origin, method }: { origin?: string; method?: string } = {}) => {
      return {
        method: method || 'GET',
        headers: {
          origin: origin || mockOrigin,
        },
      } as IncomingMessage;
    };

    const mockResponse = (presetCors?: string) => {
      const res = {} as OutgoingMessage;
      res.setHeader = spy(() => {
        return res;
      });
      res.getHeader = spy((headerName: string) => {
        if (headerName === 'Access-Control-Allow-Origin') {
          return presetCors;
        } else {
          return undefined;
        }
      });

      return res;
    };

    it('should return true if origin is found in allowedOrigins from JSS_ALLOWED_ORIGINS env variable', () => {
      const req = mockRequest();
      const res = mockResponse();
      process.env.JSS_ALLOWED_ORIGINS = mockOrigin;
      expect(enforceCors(req, res)).to.be.equal(true);
      delete process.env.JSS_ALLOWED_ORIGINS;
    });

    it('should return true when theres no origin header', () => {
      const req = {
        headers: {
          origin: undefined,
        },
      } as IncomingMessage;
      const res = mockResponse();

      expect(enforceCors(req, res)).to.be.equal(true);
    });

    it('should return true if origin is found in allowedOrigins passed as argument', () => {
      const req = mockRequest({ origin: 'http://allowed.com' });
      const res = mockResponse();

      expect(enforceCors(req, res, ['http://allowed.com'])).to.be.equal(true);
    });

    it('should return false if origin matches neither allowedOrigins from JSS_ALLOWED_ORIGINS env variable nor argument', () => {
      const req = mockRequest({ origin: 'https://notallowed.com' });
      const res = mockResponse();
      process.env.JSS_ALLOWED_ORIGINS = 'https://strictallowed.com, https://alsoallowed.com';
      expect(enforceCors(req, res, ['https://paramallowed.com'])).to.be.equal(false);
      delete process.env.JSS_ALLOWED_ORIGINS;
    });

    it('should return true when origin matches a wildcard value from allowedOrigins', () => {
      const req = mockRequest({ origin: 'https://allowed.dev.com' });
      const res = mockResponse();
      expect(enforceCors(req, res, ['https://allowed.*.com'])).to.be.equal(true);
    });

    it('should set Access-Control-Allow-Origin and Access-Control-Allow-Methods headers for matching origin', () => {
      const req = mockRequest();
      const res = mockResponse();
      const allowedMethods = 'GET, POST, OPTIONS, DELETE, PUT, PATCH';
      enforceCors(req, res, [mockOrigin]);
      expect(res.setHeader).to.have.been.called.with('Access-Control-Allow-Origin', mockOrigin);
      expect(res.setHeader).to.have.been.called.with(
        'Access-Control-Allow-Methods',
        allowedMethods
      );
    });

    it('should set CORS headers for preflight OPTIONS request', () => {
      const req = mockRequest({ method: 'OPTIONS' });
      const res = mockResponse();
      const allowedMethods = 'GET, POST, OPTIONS, DELETE, PUT, PATCH';
      enforceCors(req, res, [mockOrigin]);
      expect(res.setHeader).to.have.been.called.with('Access-Control-Allow-Origin', mockOrigin);
      expect(res.setHeader).to.have.been.called.with(
        'Access-Control-Allow-Methods',
        allowedMethods
      );
      expect(res.setHeader).to.have.been.called.with(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization'
      );
    });

    it('should consider existing CORS header when present', () => {
      const req = mockRequest({ origin: 'https://preallowed.com' });
      const res = mockResponse('https://preallowed.com');
      expect(enforceCors(req, res)).to.be.equal(true);
    });
  });

  describe('getAllowedOriginsFromEnv', () => {
    it('should return an empty array when JSS_ALLOWED_ORIGINS is not set', () => {
      delete process.env.JSS_ALLOWED_ORIGINS;
      expect(getAllowedOriginsFromEnv()).to.be.empty;
    });

    it('should return an array of allowed origins from JSS_ALLOWED_ORIGINS', () => {
      process.env.JSS_ALLOWED_ORIGINS = 'https://allowed.com, https://alsoallowed.com';
      expect(getAllowedOriginsFromEnv()).to.deep.equal([
        'https://allowed.com',
        'https://alsoallowed.com',
      ]);
      delete process.env.JSS_ALLOWED_ORIGINS;
    });
  });

  describe('isJavascriptUrl', () => {
    const blocked = [
      'javascript:alert(1)',
      'JAVASCRIPT:void(0)',
      'JaVaScRiPt:alert(1)',
      ' javascript:alert(1)',
      '\tjavascript:alert(1)',
      '\njavascript:alert(1)',
      '\r\n javascript:void(0)',
      'java\nscript:alert(1)',
      'java\tscript:alert(1)',
      'java\rscript:void(0)',
      'j\na\tv\ra\ns\tc\nr\ni\tp\nt:alert(1)',
    ];

    const allowed = [
      'https://example.com',
      'http://example.com',
      'mailto:editor@example.com',
      'tel:+15551212',
      '/lorem',
      '/javascript:alert(1)',
      'notjavascript:alert(1)',
      'java script:alert(1)',
      '',
    ];

    blocked.forEach((url) => {
      it(`blocks ${JSON.stringify(url)}`, () => {
        expect(isJavascriptUrl(url)).to.equal(true);
      });
    });

    allowed.forEach((url) => {
      it(`allows ${JSON.stringify(url)}`, () => {
        expect(isJavascriptUrl(url)).to.equal(false);
      });
    });
  });

  describe('isRegexOrUrl', () => {
    it('should return "url" for valid URL-like strings', () => {
      expect(isRegexOrUrl('/path/to/resource?param=value')).to.equal('url');
      expect(isRegexOrUrl('/another/path')).to.equal('url');
    });

    it('should return "regex" for non-URL strings', () => {
      expect(isRegexOrUrl('/path/.*')).to.equal('regex');
      expect(isRegexOrUrl('^/path/(\\d+)$')).to.equal('regex');
    });
  });

  describe('areURLSearchParamsEqual', () => {
    it('should return true for equal URLSearchParams objects', () => {
      const params1 = new URLSearchParams('a=1&b=2&c=3');
      const params2 = new URLSearchParams('c=3&b=2&a=1');
      expect(areURLSearchParamsEqual(params1, params2)).to.be.true;
    });

    it('should return false for different URLSearchParams objects', () => {
      const params1 = new URLSearchParams('a=1&b=2');
      const params2 = new URLSearchParams('a=1&b=3');
      expect(areURLSearchParamsEqual(params1, params2)).to.be.false;
    });

    it('should return false if one of the URLSearchParams objects is empty', () => {
      const params1 = new URLSearchParams('a=1&b=2');
      const params2 = new URLSearchParams();
      expect(areURLSearchParamsEqual(params1, params2)).to.be.false;
    });
  });

  describe('mergeURLSearchParams', () => {
    it('should merge two URLSearchParams objects with unique keys', () => {
      const params1 = new URLSearchParams('a=1&b=2');
      const params2 = new URLSearchParams('c=3&d=4');

      expect(mergeURLSearchParams(params1, params2)).to.equal('a=1&b=2&c=3&d=4');
    });

    it('should override keys from the first object with keys from the second', () => {
      const params1 = new URLSearchParams('a=1&b=2');
      const params2 = new URLSearchParams('b=3&c=4');

      expect(mergeURLSearchParams(params1, params2)).to.equal('a=1&b=3&c=4');
    });

    it('should return only the second object if the first is empty', () => {
      const params1 = new URLSearchParams();
      const params2 = new URLSearchParams('a=1&b=2');

      expect(mergeURLSearchParams(params1, params2)).to.equal('a=1&b=2');
    });

    it('should return only the first object if the second is empty', () => {
      const params1 = new URLSearchParams('a=1&b=2');
      const params2 = new URLSearchParams();

      expect(mergeURLSearchParams(params1, params2)).to.equal('a=1&b=2');
    });

    it('should return an empty string if both objects are empty', () => {
      const params1 = new URLSearchParams();
      const params2 = new URLSearchParams();

      expect(mergeURLSearchParams(params1, params2)).to.equal('');
    });
  });

  describe('escapeNonSpecialQuestionMarks', () => {
    it('should return regex patterns unchanged', () => {
      expect(escapeNonSpecialQuestionMarks('^/testpage/?$')).to.equal('^/testpage/?$');
      expect(escapeNonSpecialQuestionMarks('^/path(abc)?/def*?/ghi+?$')).to.equal(
        '^/path(abc)?/def*?/ghi+?$'
      );
    });

    it('should escape literal question marks in non-regex strings', () => {
      expect(escapeNonSpecialQuestionMarks('abc?def?ghi')).to.equal('abc\\?def\\?ghi');
      expect(escapeNonSpecialQuestionMarks('abc.*?def+?ghi')).to.equal('abc.*\\?def+\\?ghi');
    });

    it('should handle empty strings', () => {
      expect(escapeNonSpecialQuestionMarks('')).to.equal('');
    });
  });
});
