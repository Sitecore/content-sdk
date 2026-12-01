/* eslint-disable no-unused-expressions */
import React from 'react';
import { expect } from 'chai';
import {
  isDynamicComponent,
  isSingleComponentEntry,
  isVariantRequested,
  resolveVariant,
} from './components';

describe('sharedTypes/components', () => {
  const DefaultExport = () => <div>default</div>;
  const DefaultVariant = () => <div>Default</div>;
  const BannerVariant = () => <div>Banner</div>;

  describe('isVariantRequested', () => {
    it('should return false when no variant or the Default variant is requested', () => {
      expect(isVariantRequested()).to.be.false;
      expect(isVariantRequested('')).to.be.false;
      expect(isVariantRequested('Default')).to.be.false;
    });

    it('should return true for a non-default variant', () => {
      expect(isVariantRequested('Banner')).to.be.true;
    });
  });

  describe('resolveVariant', () => {
    it('should return the requested variant export', () => {
      expect(resolveVariant({ Default: DefaultVariant, Banner: BannerVariant }, 'Banner')).to.equal(
        BannerVariant
      );
    });

    it('should return undefined for a missing variant without falling back to Default', () => {
      expect(resolveVariant({ Default: DefaultVariant }, 'Banner')).to.be.undefined;
    });

    it('should return the default export when no variant is requested', () => {
      expect(resolveVariant({ default: DefaultExport, Default: DefaultVariant })).to.equal(
        DefaultExport
      );
      expect(resolveVariant({ Default: DefaultVariant }, 'Default')).to.equal(DefaultVariant);
    });

    it('should return undefined when the module has no default export', () => {
      expect(resolveVariant({ Banner: BannerVariant })).to.be.undefined;
    });
  });

  describe('isSingleComponentEntry', () => {
    it('should return true for function, forwardRef and memo components', () => {
      expect(isSingleComponentEntry(DefaultVariant)).to.be.true;
      expect(isSingleComponentEntry(React.forwardRef(() => null))).to.be.true;
      expect(isSingleComponentEntry(React.memo(() => null))).to.be.true;
    });

    it('should return false for module objects and empty values', () => {
      expect(isSingleComponentEntry({ Default: DefaultVariant })).to.be.false;
      expect(isSingleComponentEntry(null)).to.be.false;
      expect(isSingleComponentEntry(undefined)).to.be.false;
    });
  });

  describe('isDynamicComponent', () => {
    it('should detect Pages Router and App Router dynamic() components', () => {
      expect(isDynamicComponent({ render: { preload: () => {} } })).to.be.true;
      expect(isDynamicComponent(Object.assign(() => null, { displayName: 'LoadableComponent' }))).to
        .be.true;
    });

    it('should return false for regular components', () => {
      expect(isDynamicComponent(DefaultVariant)).to.be.false;
      expect(isDynamicComponent(undefined)).to.be.false;
    });
  });
});
