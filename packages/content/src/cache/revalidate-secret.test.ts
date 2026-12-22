import { expect } from 'chai';
import { resolveConfiguredRevalidateSecret } from './revalidate-secret';

describe('resolveConfiguredRevalidateSecret', () => {
  it('prefers an explicit option over the env value', () => {
    expect(resolveConfiguredRevalidateSecret(' from-option ', 'from-env')).to.equal('from-option');
  });

  it('falls back to the env value when the option is omitted', () => {
    expect(resolveConfiguredRevalidateSecret(undefined, ' from-env ')).to.equal('from-env');
  });

  it('treats an explicit empty option as unset instead of reading the env value', () => {
    expect(resolveConfiguredRevalidateSecret('', 'from-env')).to.equal(undefined);
  });

  it('returns undefined for whitespace-only or missing values', () => {
    expect(resolveConfiguredRevalidateSecret('   ', 'from-env')).to.equal(undefined);
    expect(resolveConfiguredRevalidateSecret(undefined, '  ')).to.equal(undefined);
    expect(resolveConfiguredRevalidateSecret(undefined, undefined)).to.equal(undefined);
  });
});
