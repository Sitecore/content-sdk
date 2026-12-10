import { expect } from 'chai';
import { redactSensitiveHeaders, REDACTED_HEADER_VALUE } from './redact-headers';

describe('redactSensitiveHeaders', () => {
  it('should redact the editing secret header case-insensitively', () => {
    const headers = {
      host: 'localhost:3000',
      'X-Sitecore-Editing-Secret': 'top-secret',
    };

    expect(redactSensitiveHeaders(headers)).to.deep.equal({
      host: 'localhost:3000',
      'X-Sitecore-Editing-Secret': REDACTED_HEADER_VALUE,
    });
    expect(headers['X-Sitecore-Editing-Secret']).to.equal('top-secret');
  });

  it('should redact multiple values and preserve other headers', () => {
    expect(
      redactSensitiveHeaders({
        'x-sitecore-editing-secret': ['one', 'two'],
        accept: '*/*',
      })
    ).to.deep.equal({
      'x-sitecore-editing-secret': REDACTED_HEADER_VALUE,
      accept: '*/*',
    });
  });
});
