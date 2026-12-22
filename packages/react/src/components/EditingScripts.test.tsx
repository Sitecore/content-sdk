/* eslint-disable no-unused-expressions */
import React from 'react';
import { expect } from 'chai';
import { render } from '@testing-library/react';
import {
  LayoutServiceData,
  LayoutServicePageState,
  RenderingType,
} from '@sitecore-content-sdk/content/layout';
import { EditingScripts } from './EditingScripts';
import { SitecoreProvider } from './SitecoreProvider';
import {
  getContentSdkPagesClientData,
  getDesignLibraryScriptLink,
  PreviewHost,
  DesignLibraryMode,
} from '@sitecore-content-sdk/content/editing';
import { PageMode } from '@sitecore-content-sdk/content/client';
import sinon from 'sinon';

describe('<EditingScripts />', () => {
  const mockComponentMap = new Map();

  const mode: PageMode = {
    name: LayoutServicePageState.Edit,
    isEditing: true,
  };

  const getLayoutData = ({
    pageState,
    pageEditing,
    clientData,
    clientScripts,
    renderingType,
  }: {
    pageEditing: boolean;
    pageState?: LayoutServicePageState;
    clientData?: Record<string, Record<string, unknown>>;
    clientScripts?: string[];
    renderingType?: RenderingType;
  }): LayoutServiceData => ({
    sitecore: {
      context: {
        pageState,
        pageEditing,
        renderingType,
        site: {
          name: 'ContentSdkTestWeb',
        },
        language: 'en',
        clientData: clientData || {
          foo: {
            x: 1,
            y: '1',
            z: true,
          },
          bar: {
            a: 2,
            b: '2',
            c: false,
          },
        },
        clientScripts: clientScripts || [
          'http://test.foo/script1.js',
          'http://test.foo/script2.js',
        ],
      },
      route: null,
    },
  });

  it('should render nothing when not in editing', () => {
    const mode: PageMode = {
      name: LayoutServicePageState.Normal,
      isNormal: true,
      isPreview: false,
      isEditing: false,
      isDesignLibrary: false,
      designLibrary: {
        isVariantGeneration: false,
      },
    };

    const page = {
      locale: 'en',
      layout: {
        sitecore: {
          context: {},
          route: null,
        },
      },
      mode,
    };

    const component = render(
      <SitecoreProvider componentMap={mockComponentMap} page={page}>
        <EditingScripts />
      </SitecoreProvider>,
      { container: document.body }
    );

    expect(component.baseElement.innerHTML).to.be.empty;
    expect(component.container.querySelectorAll('script')).to.have.length(0);
  });

  describe('should render Pages scripts when in Edit mode', () => {
    it('should render scripts', () => {
      const layoutData = getLayoutData({
        pageState: LayoutServicePageState.Edit,
        pageEditing: true,
      });

      const page = {
        locale: 'en',
        layout: layoutData,
        mode,
      };

      const component = render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      const scripts = component.baseElement;
      const contentSdkScriptsLength = Object.keys(getContentSdkPagesClientData()).length;

      expect(scripts?.querySelectorAll('script')).to.have.length(4 + contentSdkScriptsLength);

      const script1 = scripts?.querySelectorAll('script')[0];
      expect(script1?.getAttribute('src')).to.equal('http://test.foo/script1.js');

      const script2 = scripts?.querySelectorAll('script')[1];
      expect(script2?.getAttribute('src')).to.equal('http://test.foo/script2.js');

      const script3 = scripts?.querySelectorAll('script')[2];
      expect(script3?.getAttribute('id')).to.equal('foo');
      expect(script3?.getAttribute('type')).to.equal('application/json');
      expect(script3?.outerHTML).to.equal(
        '<script id="foo" type="application/json">{"x":1,"y":"1","z":true}</script>'
      );

      const script4 = scripts?.querySelectorAll('script')[3];
      expect(script4?.getAttribute('id')).to.equal('bar');
      expect(script4?.getAttribute('type')).to.equal('application/json');
      expect(script4?.outerHTML).to.equal(
        '<script id="bar" type="application/json">{"a":2,"b":"2","c":false}</script>'
      );
    });

    it('should render content sdk pages script elements when data is not provided', () => {
      const layoutData = getLayoutData({
        pageState: LayoutServicePageState.Edit,
        pageEditing: true,
        clientData: {},
        clientScripts: [],
      });

      const page = {
        locale: 'en',
        layout: layoutData,
        mode,
      };

      const component = render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      const scripts = component.baseElement;
      const ids = Object.keys(getContentSdkPagesClientData());
      ids.forEach((id) => {
        expect(component.container.querySelector(`#${id}`)).to.not.be.null;
      });
      expect(scripts.querySelectorAll('script')).to.have.length(ids.length);
    });
  });

  describe('Design Library scripts', () => {
    const mode: PageMode = {
      name: DesignLibraryMode.Normal,
      isDesignLibrary: true,
    };

    it('should render Design Library script when rendering type is component', () => {
      const layoutData = getLayoutData({
        pageEditing: false,
        pageState: LayoutServicePageState.Normal,
        renderingType: RenderingType.Component,
        clientData: {},
        clientScripts: [],
      });

      const page = {
        locale: 'en',
        layout: layoutData,
        mode,
      };

      const component = render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      const scripts = component.baseElement;
      expect(scripts.querySelectorAll('script')).to.have.length(1);
      const script1 = scripts?.querySelectorAll('script')[0];
      expect(script1.getAttribute('src')).to.contain(`${getDesignLibraryScriptLink()}?cb=`);
    });

    it('should render Design Library script with custom design library url when rendering type is component', () => {
      const layoutData = getLayoutData({
        pageEditing: false,
        pageState: LayoutServicePageState.Normal,
        renderingType: RenderingType.Component,
        clientData: {},
        clientScripts: [],
      });

      const page = {
        locale: 'en',
        layout: layoutData,
        mode,
      };

      const stagingEdgeUrl = 'http://edge-staging';

      const component = render(
        <SitecoreProvider
          componentMap={mockComponentMap}
          page={page}
          api={{ edge: { edgeUrl: stagingEdgeUrl, contextId: 'id' } }}
        >
          <EditingScripts />
        </SitecoreProvider>
      );

      const scripts = component.baseElement;
      expect(scripts.querySelectorAll('script')).to.have.length(1);
      const script1 = scripts?.querySelectorAll('script')[0];
      expect(script1.getAttribute('src')).to.contain(
        `${getDesignLibraryScriptLink(stagingEdgeUrl)}?cb=`
      );
    });

    it('should append UTC cache-buster in HH-DD-MM-YYYY format (zero-padded) across edge cases', () => {
      // Use sinon fake timers instead of overriding Date directly

      const cases = [
        { date: '2024-01-02T03:04:05.000Z', expected: '03-02-01-2024' }, // single-digit month/day/hour
        { date: '2024-11-12T13:00:00.000Z', expected: '13-12-11-2024' }, // double-digit month/day/hour
        { date: '2024-12-31T23:59:59.000Z', expected: '23-31-12-2024' }, // end of year
        { date: '2025-01-01T00:00:00.000Z', expected: '00-01-01-2025' }, // start of year, hour 00
        { date: '2024-03-09T09:00:00.000Z', expected: '09-09-03-2024' }, // leading zero hour/day/month
      ];

      cases.forEach(({ date, expected }) => {
        const clock = sinon.useFakeTimers(new Date(date).getTime());
        try {
          const layoutData = getLayoutData({
            pageEditing: false,
            pageState: LayoutServicePageState.Normal,
            renderingType: RenderingType.Component,
            clientData: {},
            clientScripts: [],
          });

          const page = { locale: 'en', layout: layoutData, mode };

          const host = document.createElement('div');
          const { container } = render(
            <SitecoreProvider componentMap={mockComponentMap} page={page}>
              <EditingScripts />
            </SitecoreProvider>,
            { container: host }
          );

          const script1 = container.querySelectorAll('script')[0];
          const src = script1?.getAttribute('src') || '';
          const cbValue = new URL(src).searchParams.get('cb');
          expect(cbValue).to.equal(expected);
        } finally {
          clock.restore();
        }
      });
    });
  });

  describe('theme preview wiring', () => {
    const themeStyleId = 'sitecore-theme-preview';

    const dispatchThemeUpdate = (css: string) => {
      window.dispatchEvent(
        new window.MessageEvent('message', {
          origin: window.location.origin,
          data: { name: 'theme-update', message: { css } },
        })
      );
    };

    afterEach(() => {
      document.getElementById(themeStyleId)?.remove();
    });

    it('should inject theme-update css when rendering full-page editing scripts', () => {
      const layoutData = getLayoutData({
        pageState: LayoutServicePageState.Edit,
        pageEditing: true,
      });

      const page = { locale: 'en', layout: layoutData, mode };

      render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      dispatchThemeUpdate('body { color: teal; }');

      expect(document.getElementById(themeStyleId)?.textContent).to.equal('body { color: teal; }');
    });

    it('should inject theme-update css when rendering Design Library scripts', () => {
      const designLibraryMode: PageMode = {
        name: DesignLibraryMode.LowCode,
        isEditing: true,
        isDesignLibrary: true,
        designLibrary: { isVariantGeneration: false, isLowCode: true },
      };

      const layoutData = getLayoutData({
        pageEditing: false,
        pageState: LayoutServicePageState.Normal,
        renderingType: RenderingType.Component,
        clientData: {},
        clientScripts: [],
      });

      const page = { locale: 'en', layout: layoutData, mode: designLibraryMode };

      render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      dispatchThemeUpdate('body { color: navy; }');

      expect(document.getElementById(themeStyleId)?.textContent).to.equal('body { color: navy; }');
    });

    it('should inject theme-update css in preview mode without rendering editing scripts', () => {
      const previewMode: PageMode = {
        name: LayoutServicePageState.Preview,
        isNormal: false,
        isPreview: true,
        isEditing: false,
        isDesignLibrary: false,
        designLibrary: { isVariantGeneration: false, isLowCode: false },
      };

      const layoutData = getLayoutData({
        pageState: LayoutServicePageState.Preview,
        pageEditing: false,
      });

      const page = { locale: 'en', layout: layoutData, mode: previewMode };

      const component = render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      expect(component.baseElement.querySelectorAll('script')).to.have.length(0);

      dispatchThemeUpdate('body { color: olive; }');

      expect(document.getElementById(themeStyleId)?.textContent).to.equal('body { color: olive; }');
    });

    it('should load only the RH script and keep theme updates in Design Studio preview', () => {
      const mode: PageMode = {
        name: LayoutServicePageState.Preview,
        isNormal: false,
        isPreview: true,
        previewHost: PreviewHost.DesignStudio,
        isEditing: false,
        isDesignLibrary: false,
        designLibrary: { isVariantGeneration: false, isLowCode: false },
      };
      const layout = getLayoutData({
        pageState: LayoutServicePageState.Preview,
        pageEditing: false,
      });
      const edgeUrl = 'https://edge.example.com';
      const { container } = render(
        <SitecoreProvider
          componentMap={mockComponentMap}
          page={{ locale: 'en', layout, mode }}
          api={{
            edge: { edgeUrl, contextId: 'id', clientContextId: 'client-id' },
            local: { apiHost: '', apiKey: '', path: '' },
          }}
        >
          <EditingScripts />
        </SitecoreProvider>
      );

      const scripts = container.querySelectorAll('script');
      expect(scripts).to.have.length(1);
      expect(scripts[0].src).to.contain(`${getDesignLibraryScriptLink(edgeUrl)}?cb=`);

      dispatchThemeUpdate('body { color: blue; }');
      expect(document.getElementById(themeStyleId)?.textContent).to.equal('body { color: blue; }');
    });

    it('should not inject theme-update css when not in editing mode', () => {
      const normalMode: PageMode = {
        name: LayoutServicePageState.Normal,
        isNormal: true,
        isPreview: false,
        isEditing: false,
        isDesignLibrary: false,
        designLibrary: { isVariantGeneration: false, isLowCode: false },
      };

      const layoutData = getLayoutData({
        pageState: LayoutServicePageState.Normal,
        pageEditing: false,
      });

      const page = { locale: 'en', layout: layoutData, mode: normalMode };

      render(
        <SitecoreProvider componentMap={mockComponentMap} page={page}>
          <EditingScripts />
        </SitecoreProvider>
      );

      dispatchThemeUpdate('body { color: maroon; }');

      expect(document.getElementById(themeStyleId)).to.be.null;
    });
  });
});
