/* eslint-disable no-unused-expressions, @typescript-eslint/no-unused-expressions */
import React, { FC } from 'react';
import { expect } from 'chai';
import { Page } from '@sitecore-content-sdk/content/client';
import { SitecoreProvider, useSitecore } from './SitecoreProvider';
import { WithSitecoreProps, withSitecore } from '../enhancers/withSitecore';
import { LayoutServiceData, LayoutServicePageState } from '../index';
import { act, render } from '@testing-library/react';

describe('SitecoreProvider', () => {
  let nestedContext = {};

  interface NestedComponentProps extends WithSitecoreProps {
    anotherProperty?: string;
  }

  const NestedComponent: FC<NestedComponentProps> = () => {
    const { page } = useSitecore();
    nestedContext = page;
    return <span>Page mode is {page.mode.name}</span>;
  };

  const NestedComponentWithContext = withSitecore()(NestedComponent);
  const components = new Map();

  // minimal API stub – details don’t matter for these tests
  const apiStub = {} as any;

  const mockLayoutData: LayoutServiceData = {
    sitecore: {
      context: {
        pageEditing: false,
        site: { name: 'ContentSdkTestWeb' },
        language: 'en',
      },
      route: {
        name: 'styleguide',
        placeholders: { 'ContentSdkTestWeb-main': [] },
        itemId: 'testitemid',
      },
    },
  };

  const mockPage: Page = {
    layout: mockLayoutData,
    locale: 'en',
    mode: {
      name: LayoutServicePageState.Normal,
      isNormal: true,
      isPreview: false,
      isEditing: false,
      isDesignLibrary: false,
      designLibrary: {
        isVariantGeneration: false,
      },
    },
  };

  it('renders the component with the context', () => {
    const rendered = render(
      <SitecoreProvider api={apiStub} componentMap={components} page={mockPage}>
        <NestedComponentWithContext />
      </SitecoreProvider>
    );

    expect(nestedContext).to.deep.equal(mockPage);
    expect(rendered.getByText('Page mode is normal')).to.exist;
  });

  it('updates state when new page is received via props', () => {
    const rendered = render(
      <SitecoreProvider api={apiStub} componentMap={components} page={mockPage}>
        <NestedComponentWithContext />
      </SitecoreProvider>
    );

    expect(nestedContext).to.deep.equal(mockPage);

    const newMockPage: Page = {
      ...mockPage,
      locale: 'gr',
    };

    rendered.rerender(
      <SitecoreProvider api={apiStub} componentMap={components} page={newMockPage}>
        <NestedComponentWithContext />
      </SitecoreProvider>
    );

    expect(nestedContext).to.deep.equal({
      ...mockPage,
      locale: 'gr',
    });
  });

  it('does not render children with the previous page when a new page is received via props', () => {
    const renderedPages: Page[] = [];

    const PageRecorder: FC = () => {
      const { page } = useSitecore();
      renderedPages.push(page);
      return null;
    };

    const rendered = render(
      <SitecoreProvider api={apiStub} componentMap={components} page={mockPage}>
        <PageRecorder />
      </SitecoreProvider>
    );

    renderedPages.length = 0;

    const newMockPage: Page = {
      ...mockPage,
      layout: {
        sitecore: {
          ...mockLayoutData.sitecore,
          route: { ...mockLayoutData.sitecore.route!, name: 'new-route', itemId: 'newitemid' },
        },
      },
    };

    rendered.rerender(
      <SitecoreProvider api={apiStub} componentMap={components} page={newMockPage}>
        <PageRecorder />
      </SitecoreProvider>
    );

    expect(renderedPages).to.not.be.empty;
    renderedPages.forEach((page) => expect(page).to.deep.equal(newMockPage));
  });

  it('keeps the page set via setPage until a different page is received via props', () => {
    let setPage: ((value: Page) => void) | undefined;

    const UpdatableComponent: FC = () => {
      const context = useSitecore({ updatable: true });
      setPage = context.setPage;
      nestedContext = context.page;
      return null;
    };

    const rendered = render(
      <SitecoreProvider api={apiStub} componentMap={components} page={mockPage}>
        <UpdatableComponent />
      </SitecoreProvider>
    );

    const updatedPage: Page = { ...mockPage, locale: 'da-DK' };

    act(() => setPage!(updatedPage));

    expect(nestedContext).to.deep.equal(updatedPage);

    // Re-render with a new but deep-equal page prop: the page set via setPage is kept
    rendered.rerender(
      <SitecoreProvider api={apiStub} componentMap={components} page={{ ...mockPage }}>
        <UpdatableComponent />
      </SitecoreProvider>
    );

    expect(nestedContext).to.deep.equal(updatedPage);

    // Re-render with a different page prop: the page prop wins
    const newMockPage: Page = { ...mockPage, locale: 'gr' };

    rendered.rerender(
      <SitecoreProvider api={apiStub} componentMap={components} page={newMockPage}>
        <UpdatableComponent />
      </SitecoreProvider>
    );

    expect(nestedContext).to.deep.equal(newMockPage);
  });
});
