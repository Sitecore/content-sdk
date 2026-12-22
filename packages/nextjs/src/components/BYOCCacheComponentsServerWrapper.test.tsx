/* eslint-disable no-unused-expressions */
import React, { Suspense } from 'react';
import chai, { expect } from 'chai';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';
import proxyquire from 'proxyquire';
import { BYOCServerWrapperProps } from '@sitecore-content-sdk/react';
import type * as WrapperModule from './BYOCCacheComponentsServerWrapper';

chai.use(sinonChai);

describe('BYOCCacheComponentsServerWrapper', () => {
  const sandbox = sinon.createSandbox();
  let connection: sinon.SinonStub;
  let BYOCServerWrapper: sinon.SinonStub;
  let hasBYOCDataSourceRequest: sinon.SinonStub;
  let mod: typeof WrapperModule;

  const props = {
    params: { styles: 'my-style' },
    fields: { title: { value: 'Title' } },
    rendering: {
      componentName: 'BYOCWrapper',
      params: {
        ComponentName: 'MyComponent',
        ComponentDataOverride: JSON.stringify({ src: { url: 'https://example.com/data' } }),
      },
    },
  } as unknown as BYOCServerWrapperProps;

  beforeEach(() => {
    connection = sandbox.stub().resolves();
    BYOCServerWrapper = sandbox.stub().callsFake(() => <div />);
    hasBYOCDataSourceRequest = sandbox.stub().returns(true);

    mod = proxyquire('./BYOCCacheComponentsServerWrapper', {
      'next/server': { connection, '@noCallThru': true },
      '@sitecore-content-sdk/react': {
        BYOCServerWrapper,
        hasBYOCDataSourceRequest,
        '@noCallThru': true,
      },
    });
  });

  afterEach(() => {
    sandbox.restore();
  });

  const renderBody = async (element: React.JSX.Element) => {
    expect(element.type).to.equal(Suspense);
    const child = element.props.children as React.ReactElement<{ [key: string]: unknown }>;
    return (child.type as (p: unknown) => Promise<React.ReactElement>)(child.props);
  };

  it('should check rendering params for a data source request', () => {
    mod.BYOCCacheComponentsServerWrapper(props);

    expect(hasBYOCDataSourceRequest).to.have.been.calledOnceWith(props.rendering.params);
  });

  it('should render BYOCServerWrapper at request time behind Suspense when data is fetched', async () => {
    const rendered = await renderBody(mod.BYOCCacheComponentsServerWrapper(props));

    expect(connection).to.have.been.calledOnce;
    expect(rendered.type).to.equal(BYOCServerWrapper);
    expect(rendered.props).to.deep.equal(props);
  });

  it('should wait for connection before rendering BYOCServerWrapper', async () => {
    let resolveConnection: () => void = () => {};
    connection.returns(new Promise<void>((resolve) => (resolveConnection = resolve)));

    let settled = false;
    const body = renderBody(mod.BYOCCacheComponentsServerWrapper(props)).then((rendered) => {
      settled = true;
      return rendered;
    });

    await Promise.resolve();
    expect(settled).to.be.false;

    resolveConnection();
    const rendered = await body;
    expect(rendered.type).to.equal(BYOCServerWrapper);
  });

  it('should render BYOCServerWrapper directly when no data is fetched', () => {
    hasBYOCDataSourceRequest.returns(false);

    const element = mod.BYOCCacheComponentsServerWrapper(props);

    expect(element.type).to.equal(BYOCServerWrapper);
    expect(element.props).to.deep.equal(props);
    expect(connection).to.not.have.been.called;
  });

  it('should handle a rendering without params', () => {
    hasBYOCDataSourceRequest.returns(false);
    const noParams = { ...props, rendering: { componentName: 'BYOCWrapper' } };

    mod.BYOCCacheComponentsServerWrapper(noParams as BYOCServerWrapperProps);

    expect(hasBYOCDataSourceRequest).to.have.been.calledOnceWith({});
  });
});
