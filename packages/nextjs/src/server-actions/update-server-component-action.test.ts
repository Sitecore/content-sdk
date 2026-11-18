/* eslint-disable react-hooks/rules-of-hooks */
/* eslint-disable jsdoc/require-jsdoc */
/* eslint-disable no-unused-expressions */
import { expect, use } from 'chai';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';
import { ComponentUpdateModel, PreviewEventModel } from './update-server-component-action';
import {
  COMPONENT_UPDATE_CACHE_KEY_PREFIX,
  COMPONENT_PREVIEW_CACHE_KEY_PREFIX,
} from '@sitecore-content-sdk/core/editing';
import { ComponentRendering } from '@sitecore-content-sdk/core/layout';
import {
  ServerComponentPreviewEventArgs,
  GeneratedComponentData,
} from '@sitecore-content-sdk/core/codegen';
import proxyquire from 'proxyquire';

use(sinonChai);

describe('Server Component Actions', () => {
  let sandbox: sinon.SinonSandbox;
  let setCacheStub: sinon.SinonStub;
  let debugEditingStub: sinon.SinonStub;
  let fetchGeneratedComponentFromCacheStub: sinon.SinonStub;
  let updateComponentAction: any;
  let previewComponentAction: any;
  let isDesignLibraryAuthorizedFromHeadersStub: sinon.SinonStub;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    setCacheStub = sandbox.stub();
    debugEditingStub = sandbox.stub();
    fetchGeneratedComponentFromCacheStub = sandbox.stub();
    isDesignLibraryAuthorizedFromHeadersStub = sandbox.stub().resolves(true);

    originalEnv = process.env;
    process.env = { ...originalEnv, SITECORE_EDGE_URL: 'https://edge.sitecorecloud.io' };
    delete process.env.NEXT_PUBLIC_SITECORE_EDGE_URL;

    const module = proxyquire('./update-server-component-action', {
      '@sitecore-content-sdk/core/utils': {
        setCache: setCacheStub,
      },
      '@sitecore-content-sdk/core': {
        debug: {
          editing: debugEditingStub,
        },
      },
      '@sitecore-content-sdk/core/codegen': {
        fetchGeneratedComponentFromCache: fetchGeneratedComponentFromCacheStub,
      },
      '../utils/utils': {
        isDesignLibraryAuthorizedFromHeaders: isDesignLibraryAuthorizedFromHeadersStub,
      },
    });

    updateComponentAction = module.updateComponentAction;
    previewComponentAction = module.previewComponentAction;
  });

  afterEach(() => {
    sandbox.restore();
    process.env = originalEnv;
  });

  describe('updateComponentAction', () => {
    it('should set cache with updated component rendering', async () => {
      const componentUpdate: ComponentUpdateModel = {
        uid: 'test-uid-123',
        rendering: {
          uid: 'test-uid-123',
          componentName: 'ContentBlock',
          fields: {
            heading: { value: 'Updated Heading' },
            content: { value: 'Updated Content' },
          },
          params: {
            variant: 'primary',
          },
        } as ComponentRendering,
      };

      await updateComponentAction(componentUpdate);

      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_UPDATE_CACHE_KEY_PREFIX}test-uid-123`,
        {
          uid: 'test-uid-123',
          rendering: {
            fields: componentUpdate.rendering!.fields,
            params: componentUpdate.rendering!.params,
          },
        }
      );
      expect(debugEditingStub).to.have.been.calledWith(
        'Updating server component cache for Update Component: test-uid-123'
      );
      expect(fetchGeneratedComponentFromCacheStub).to.not.have.been.called;
    });

    it('should ignore generated component data supplied by the client', async () => {
      const generatedComponentData: GeneratedComponentData = {
        uid: 'test-uid-456',
        code: {
          type: 'function',
          content: 'const Component = () => <div>Generated</div>',
        },
        styles: {
          type: 'style-element',
          content: '.generated { color: blue; }',
          styleImport: {
            name: 'styles',
            content: {},
          },
        },
        imports: [],
      };

      const componentUpdate = {
        uid: 'test-uid-456',
        generatedComponentData,
        rendering: {
          uid: 'test-uid-456',
          fields: { heading: { value: 'Updated Heading' } },
          params: { variant: 'primary' },
        },
      };

      await updateComponentAction(componentUpdate as unknown as ComponentUpdateModel);

      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_UPDATE_CACHE_KEY_PREFIX}test-uid-456`,
        {
          uid: 'test-uid-456',
          rendering: {
            fields: componentUpdate.rendering.fields,
            params: componentUpdate.rendering.params,
          },
        }
      );
      expect(debugEditingStub).to.have.been.calledWith(
        'Updating server component cache for Update Component: test-uid-456'
      );
      expect(fetchGeneratedComponentFromCacheStub).to.not.have.been.called;
    });

    it('should fetch generated component data using the server Edge URL', async () => {
      const generatedComponentData: GeneratedComponentData = {
        uid: 'test-uid-457',
        code: { type: 'function', content: 'server fetched component' },
        styles: {
          type: 'style-element',
          content: '.server { color: blue; }',
          styleImport: { name: 'styles', content: {} },
        },
        imports: [],
      };
      fetchGeneratedComponentFromCacheStub.resolves(generatedComponentData);
      process.env.SITECORE_EDGE_URL = 'https://trusted-edge.example.com';

      await (updateComponentAction as any)(
        { uid: 'test-uid-457', cache: { id: 'cache-id', token: 'cache-token' } },
        'https://attacker.example.com'
      );

      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledOnceWith(
        'cache-id',
        'cache-token',
        'https://trusted-edge.example.com'
      );
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_UPDATE_CACHE_KEY_PREFIX}test-uid-457`,
        { uid: 'test-uid-457', rendering: undefined, generatedComponentData }
      );
    });

    it('should not update cache when editing secret is invalid', async () => {
      isDesignLibraryAuthorizedFromHeadersStub.resolves(false);

      const componentUpdate: ComponentUpdateModel = {
        uid: 'test-uid-unauthorized',
        rendering: {
          uid: 'test-uid-unauthorized',
          componentName: 'ContentBlock',
        } as ComponentRendering,
      };

      try {
        await updateComponentAction(componentUpdate);
        expect.fail('expected updateComponentAction to reject');
      } catch (error) {
        expect((error as Error).message).to.equal('Unauthorized');
      }

      expect(setCacheStub).to.not.have.been.called;
      expect(debugEditingStub).to.have.been.calledWith('empty / invalid editing secret');
    });
  });

  describe('previewComponentAction', () => {
    it('should not update cache when editing secret is invalid', async () => {
      isDesignLibraryAuthorizedFromHeadersStub.resolves(false);

      try {
        await previewComponentAction({ uid: 'test-uid-unauthorized', args: undefined as any }, null);
        expect.fail('expected previewComponentAction to reject');
      } catch (error) {
        expect((error as Error).message).to.equal('Unauthorized');
      }

      expect(setCacheStub).to.not.have.been.called;
      expect(fetchGeneratedComponentFromCacheStub).to.not.have.been.called;
    });

    it('should fetch generated component data when args is provided', async () => {
      const args: ServerComponentPreviewEventArgs = {
        name: 'component:generation:component-preview',
        message: {
          cache: {
            id: 'cache-id-123',
            token: 'cache-token-456',
          },
        },
      };

      const fetchedGeneratedComponentData: GeneratedComponentData = {
        uid: 'test-uid-789',
        code: {
          type: 'function',
          content: 'const Component = () => <div>Fetched</div>',
        },
        styles: {
          type: 'style-element',
          content: '.fetched { color: green; }',
          styleImport: {
            name: 'styles',
            content: {},
          },
        },
        imports: [],
      };

      fetchGeneratedComponentFromCacheStub.resolves(fetchedGeneratedComponentData);

      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-789',
        args,
      };

      await previewComponentAction(previewEvent, null);

      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledOnce;
      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledWith(
        'cache-id-123',
        'cache-token-456',
        'https://edge.sitecorecloud.io'
      );

      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_PREVIEW_CACHE_KEY_PREFIX}test-uid-789`,
        {
          uid: 'test-uid-789',
          rendering: undefined,
          generatedComponentData: fetchedGeneratedComponentData,
          error: undefined,
        }
      );

      expect(debugEditingStub).to.have.been.calledWith(
        'Updating server component cache for Preview Component: test-uid-789'
      );
    });

    it('should set cache with undefined generatedComponentData when no args provided', async () => {
      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-no-preview',
        args: undefined as any, // simulating no preview event arguments provided
      };

      await previewComponentAction(previewEvent, null);

      expect(fetchGeneratedComponentFromCacheStub).to.not.have.been.called;
      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_PREVIEW_CACHE_KEY_PREFIX}test-uid-no-preview`,
        {
          uid: 'test-uid-no-preview',
          rendering: undefined,
          error: 'No preview event arguments provided',
        }
      );
      expect(debugEditingStub).to.have.been.calledTwice;
      expect(debugEditingStub.firstCall).to.have.been.calledWith(
        'Updating server component cache for Preview Component: test-uid-no-preview'
      );
      expect(debugEditingStub.secondCall).to.have.been.calledWith(
        'No preview event arguments provided for Component: test-uid-no-preview'
      );
    });

    it('should ignore a client Edge URL and use the server Edge URL', async () => {
      const customEdgeUrl = 'https://custom-edge.example.com';

      const args: ServerComponentPreviewEventArgs = {
        name: 'component:generation:component-preview',
        message: {
          cache: {
            id: 'cache-id-env',
            token: 'cache-token-env',
          },
        },
      };

      const fetchedGeneratedComponentData: GeneratedComponentData = {
        uid: 'test-uid-env',
        code: {
          type: 'function',
          content: 'const Component = () => <div>Env Test</div>',
        },
        styles: {
          type: 'style-element',
          content: '.env { color: red; }',
          styleImport: {
            name: 'styles',
            content: {},
          },
        },
        imports: [],
      };

      fetchGeneratedComponentFromCacheStub.resolves(fetchedGeneratedComponentData);

      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-env',
        args,
      };

      process.env.SITECORE_EDGE_URL = customEdgeUrl;
      await (previewComponentAction as any)(
        previewEvent,
        null,
        'https://attacker.example.com'
      );

      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledWith(
        'cache-id-env',
        'cache-token-env',
        customEdgeUrl
      );
    });

    it('should handle undefined edgeUrl when not provided', async () => {
      const args: ServerComponentPreviewEventArgs = {
        name: 'component:generation:component-preview',
        message: {
          cache: {
            id: 'cache-id-no-env',
            token: 'cache-token-no-env',
          },
        },
      };

      const fetchedGeneratedComponentData: GeneratedComponentData = {
        uid: 'test-uid-no-env',
        code: {
          type: 'function',
          content: 'const Component = () => <div>No Env</div>',
        },
        styles: {
          type: 'style-element',
          content: '.no-env { color: yellow; }',
          styleImport: {
            name: 'styles',
            content: {},
          },
        },
        imports: [],
      };

      fetchGeneratedComponentFromCacheStub.resolves(fetchedGeneratedComponentData);

      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-no-env',
        args,
      };

      delete process.env.SITECORE_EDGE_URL;
      await previewComponentAction(previewEvent, null);

      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledWith(
        'cache-id-no-env',
        'cache-token-no-env',
        undefined
      );
    });

    it('should handle fetch errors and set error in cache', async () => {
      const args: ServerComponentPreviewEventArgs = {
        name: 'component:generation:component-preview',
        message: {
          cache: {
            id: 'cache-id-error',
            token: 'cache-token-error',
          },
        },
      };

      const fetchError = new Error(
        'Failed to fetch generated component data from cache for id: cache-id-error. Response Status: 404, Response Status Text: Not Found'
      );
      fetchGeneratedComponentFromCacheStub.rejects(fetchError);

      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-error',
        args,
      };

      await previewComponentAction(previewEvent, null);

      expect(fetchGeneratedComponentFromCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_PREVIEW_CACHE_KEY_PREFIX}test-uid-error`,
        {
          uid: 'test-uid-error',
          rendering: undefined,
          error: fetchError.message,
        }
      );
      expect(debugEditingStub).to.have.been.calledTwice;
      expect(debugEditingStub.firstCall).to.have.been.calledWith(
        'Updating server component cache for Preview Component: test-uid-error'
      );
      expect(debugEditingStub.secondCall).to.have.been.calledWith(
        'Error fetching generated component data from cache for Component: test-uid-error',
        fetchError
      );
    });

    it('should handle non-Error fetch failures', async () => {
      const args: ServerComponentPreviewEventArgs = {
        name: 'component:generation:component-preview',
        message: {
          cache: {
            id: 'cache-id-string-error',
            token: 'cache-token-string-error',
          },
        },
      };

      const errorMessage = 'String error message';
      fetchGeneratedComponentFromCacheStub.rejects(new Error(errorMessage));

      const previewEvent: PreviewEventModel = {
        uid: 'test-uid-string-error',
        args,
      };

      await previewComponentAction(previewEvent, null);

      expect(setCacheStub).to.have.been.calledOnce;
      expect(setCacheStub).to.have.been.calledWith(
        `${COMPONENT_PREVIEW_CACHE_KEY_PREFIX}test-uid-string-error`,
        {
          uid: 'test-uid-string-error',
          rendering: undefined,
          error: errorMessage,
        }
      );
      expect(debugEditingStub).to.have.been.calledTwice;
      expect(debugEditingStub.firstCall).to.have.been.calledWith(
        'Updating server component cache for Preview Component: test-uid-string-error'
      );
    });
  });
});
