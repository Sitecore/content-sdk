/* eslint-disable no-unused-expressions, @typescript-eslint/no-unused-expressions */
import { expect } from 'chai';
import { constants } from '@sitecore-content-sdk/core';
import {
  getThemingStylesheetLinks,
  getThemingStylesheetUrl,
  isSiteThemingEnabled,
  getThemingHtmlAttributes,
  THEMING_HTML_ATTRIBUTE_NAME,
  THEMING_DELIVERY_CHANNEL,
  isEditingThemeRequested,
} from './theming';
import { LayoutServicePageState, RenderingType } from './models';

const { SITECORE_EDGE_PLATFORM_URL_DEFAULT } = constants;

const themeHref = (
  siteName: string,
  clientContextId: string,
  sitecoreEdgeUrl: string = SITECORE_EDGE_PLATFORM_URL_DEFAULT
) =>
  `${sitecoreEdgeUrl}/authoring/api/v1/themes/delivery/${encodeURIComponent(
    siteName
  )}/${THEMING_DELIVERY_CHANNEL}?contextID=${encodeURIComponent(clientContextId)}`;

describe('theming', () => {
  describe('getThemingStylesheetUrl', () => {
    it('builds the site theme delivery URL', () => {
      expect(getThemingStylesheetUrl('My Site', 'client-1')).to.equal(
        themeHref('My Site', 'client-1')
      );
      expect(THEMING_DELIVERY_CHANNEL).to.equal('web-css');
    });

    it('uses the provided Edge URL without a trailing slash', () => {
      expect(getThemingStylesheetUrl('site-1', 'client-1', 'https://edge.example.com/')).to.equal(
        'https://edge.example.com/authoring/api/v1/themes/delivery/site-1/web-css?contextID=client-1'
      );
    });

    it('appends edit=true when the editing theme is requested', () => {
      expect(
        getThemingStylesheetUrl('My Site', 'client-1', SITECORE_EDGE_PLATFORM_URL_DEFAULT, true)
      ).to.equal(`${themeHref('My Site', 'client-1')}&edit=true`);
    });

    it('does not append edit when the editing theme is not requested', () => {
      expect(
        getThemingStylesheetUrl('My Site', 'client-1', SITECORE_EDGE_PLATFORM_URL_DEFAULT, false)
      ).to.equal(themeHref('My Site', 'client-1'));
    });
  });

  describe('isEditingThemeRequested', () => {
    it('returns false for normal rendering', () => {
      expect(isEditingThemeRequested({})).to.be.false;
      expect(isEditingThemeRequested({ pageState: LayoutServicePageState.Normal })).to.be.false;
      expect(isEditingThemeRequested({ pageEditing: false })).to.be.false;
    });

    it('returns true for preview mode', () => {
      expect(isEditingThemeRequested({ pageState: LayoutServicePageState.Preview })).to.be.true;
    });

    it('returns true for edit mode', () => {
      expect(isEditingThemeRequested({ pageState: LayoutServicePageState.Edit })).to.be.true;
      expect(isEditingThemeRequested({ pageEditing: true })).to.be.true;
    });

    it('returns true for design library component rendering', () => {
      expect(
        isEditingThemeRequested({
          pageState: LayoutServicePageState.Normal,
          renderingType: RenderingType.Component,
        })
      ).to.be.true;
    });
  });

  describe('isSiteThemingEnabled', () => {
    it('returns false when theming is disabled', () => {
      expect(isSiteThemingEnabled('none')).to.be.false;
    });

    it('returns true when site theming is enabled', () => {
      expect(isSiteThemingEnabled('site')).to.be.true;
    });
  });

  describe('getThemingHtmlAttributes', () => {
    it('uses the data-sc-theme attribute name', () => {
      expect(THEMING_HTML_ATTRIBUTE_NAME).to.equal('data-sc-theme');
    });

    it('returns no attributes when theming is disabled', () => {
      expect(getThemingHtmlAttributes('none')).to.deep.equal({});
    });

    it('returns the data-sc-theme attribute with the mode as value when site theming is enabled', () => {
      expect(getThemingHtmlAttributes('site')).to.deep.equal({ 'data-sc-theme': 'site' });
    });
  });

  describe('getThemingStylesheetLinks', () => {
    it('returns no links when theming is disabled', () => {
      expect(
        getThemingStylesheetLinks({
          mode: 'none',
          siteName: 'example',
          clientContextId: 'client-1',
        })
      ).to.deep.equal([]);
    });

    it('returns no links when site name is missing', () => {
      expect(
        getThemingStylesheetLinks({ mode: 'site', clientContextId: 'client-1' })
      ).to.deep.equal([]);
      expect(
        getThemingStylesheetLinks({ mode: 'site', siteName: '', clientContextId: 'client-1' })
      ).to.deep.equal([]);
    });

    it('returns no links when client context id is missing', () => {
      expect(getThemingStylesheetLinks({ mode: 'site', siteName: 'example' })).to.deep.equal([]);
      expect(
        getThemingStylesheetLinks({ mode: 'site', siteName: 'example', clientContextId: '' })
      ).to.deep.equal([]);
    });

    it('returns the site theme link when mode is site', () => {
      expect(
        getThemingStylesheetLinks({
          mode: 'site',
          siteName: 'example',
          clientContextId: 'client-1',
        })
      ).to.deep.equal([
        {
          href: themeHref('example', 'client-1'),
          rel: 'stylesheet',
        },
      ]);
    });

    it('uses the provided Edge URL', () => {
      expect(
        getThemingStylesheetLinks({
          mode: 'site',
          siteName: 'example',
          clientContextId: 'client-1',
          sitecoreEdgeUrl: 'https://edge.example.com',
        })
      ).to.deep.equal([
        {
          href: themeHref('example', 'client-1', 'https://edge.example.com'),
          rel: 'stylesheet',
        },
      ]);
    });

    it('appends edit=true to the site theme link when edit is set', () => {
      expect(
        getThemingStylesheetLinks({
          mode: 'site',
          siteName: 'example',
          clientContextId: 'client-1',
          edit: true,
        })
      ).to.deep.equal([
        {
          href: `${themeHref('example', 'client-1')}&edit=true`,
          rel: 'stylesheet',
        },
      ]);
    });

    it('returns no links when edit is set but theming is disabled', () => {
      expect(
        getThemingStylesheetLinks({
          mode: 'none',
          siteName: 'example',
          clientContextId: 'client-1',
          edit: true,
        })
      ).to.deep.equal([]);
    });
  });
});
