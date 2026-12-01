/* eslint-disable no-unused-expressions */
import React from 'react';
import { expect } from 'chai';
import { createSandbox, SinonStub } from 'sinon';
import { render } from '@testing-library/react';
import { ComponentRendering } from '@sitecore-content-sdk/content/layout';
import { withVariants } from './with-variants';

describe('withVariants', () => {
  const sandbox = createSandbox();
  let consoleErrorStub: SinonStub;

  const DefaultVariant = () => <div className="default">Default</div>;
  const DefaultLowercase = () => <div className="default-lowercase">default</div>;
  const BannerVariant = (props: { rendering?: ComponentRendering; extra?: string }) => (
    <div className="banner">
      {props.rendering?.componentName} {props.extra}
    </div>
  );

  const getRendering = (fieldNames?: string): ComponentRendering => ({
    componentName: 'Promo',
    uid: 'promo-uid',
    params: fieldNames ? { FieldNames: fieldNames } : {},
  });

  beforeEach(() => {
    consoleErrorStub = sandbox.stub(console, 'error');
    sandbox.stub(console, 'log');
  });

  afterEach(() => {
    sandbox.restore();
  });

  it('should render Default export when variant is not specified', () => {
    const Component = withVariants({ Default: DefaultVariant, Banner: BannerVariant });

    const { container } = render(<Component rendering={getRendering()} />);

    expect(container.querySelector('.default')).to.exist;
  });

  it('should render Default export when Default variant is requested', () => {
    const Component = withVariants({ Default: DefaultVariant, Banner: BannerVariant });

    const { container } = render(<Component rendering={getRendering('Default')} />);

    expect(container.querySelector('.default')).to.exist;
  });

  it('should fall back to default export when Default export is not available', () => {
    const Component = withVariants({ default: DefaultLowercase, Banner: BannerVariant });

    const { container } = render(<Component rendering={getRendering()} />);

    expect(container.querySelector('.default-lowercase')).to.exist;
  });

  it('should render requested variant and pass props through', () => {
    const Component = withVariants({ Default: DefaultVariant, Banner: BannerVariant });

    const { container } = render(<Component rendering={getRendering('Banner')} extra="props" />);

    expect(container.querySelector('.banner')?.textContent).to.equal('Promo props');
    expect(container.querySelector('.default')).to.not.exist;
  });

  it('should resolve the variant from props on each render', () => {
    const Component = withVariants({ Default: DefaultVariant, Banner: BannerVariant });

    const { container, rerender } = render(<Component rendering={getRendering('Banner')} />);
    expect(container.querySelector('.banner')).to.exist;

    rerender(<Component rendering={getRendering()} />);
    expect(container.querySelector('.default')).to.exist;
    expect(container.querySelector('.banner')).to.not.exist;
  });

  it('should render missing component when variant is not exported', () => {
    const Component = withVariants({ Default: DefaultVariant });

    const { container } = render(<Component rendering={getRendering('Unknown')} />);

    expect(container.querySelector('h2')?.textContent).to.equal('Promo');
    expect(container.querySelector('p')?.textContent).to.equal(
      'Variant "Unknown" is not exported by the component module.'
    );
    expect(consoleErrorStub.called).to.be.false;
  });

  it('should render missing component when module has no default export', () => {
    const Component = withVariants({ Banner: BannerVariant });

    const { container } = render(<Component rendering={getRendering()} />);

    expect(container.querySelector('h2')?.textContent).to.equal('Promo');
    expect(container.querySelector('p')?.textContent).to.equal(
      'Default variant is not exported by the component module.'
    );
    expect(consoleErrorStub.called).to.be.false;
  });
});
