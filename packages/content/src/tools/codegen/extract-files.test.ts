/* eslint-disable no-unused-expressions, @typescript-eslint/no-unused-expressions */
import { expect } from 'chai';
import sinon from 'sinon';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { debug, constants } from '@sitecore-content-sdk/core';
import { auth } from '@sitecore-content-sdk/core/node-tools';
import { defineConfig, SitecoreConfig } from './../../config';
import { extractFiles, ExtractFilesConfig } from './extract-files';
import nock from 'nock';

const { SITECORE_EDGE_PLATFORM_URL_DEFAULT, ERROR_MESSAGES } = constants;

describe('extract-files', () => {
  const RENDERINGHOST_NAME = 'testRenderingHost';
  const sandbox = sinon.createSandbox();
  const defaultConfig = defineConfig({
    api: {
      edge: {
        contextId: '12345',
      },
      local: undefined,
    },
    defaultLanguage: '',
  });

  const mockScConfig = {
    ...defaultConfig,
    api: {
      ...defaultConfig.api,
      edge: {
        ...defaultConfig.api.edge,
      },
    },
    disableCodeGeneration: false,
  };

  let fetchFake: sinon.SinonSpy;
  let existsSyncSpy: sinon.SinonSpy;
  let fetchBehavior: (url: any, init: any) => Promise<any>;

  const normalizeMessages = (messages: string[]): string => {
    return messages.map((p) => normalizePath(p)).join('\r\n');
  };

  const normalizePath = (path: string): string => {
    return path.replace(/\\/g, '/');
  };

  beforeEach(() => {
    process.env.SITECORE = 'true';
    process.env.SITECORE_BUILD = '0451';
    process.env.SITECORE_AUTH_CLIENT_ID = 'test-client-id';
    process.env.SITECORE_AUTH_CLIENT_SECRET = 'test-client-secret';
    process.env.SITECORE_RENDERINGHOST_NAME = RENDERINGHOST_NAME;

    fetchBehavior = async () =>
      ({
        ok: true,
        status: 200,
        statusText: 'OK',
        url: 'https://example/mesh/push/api/v1/contentsdk/code/extracted',
        headers: {},
        text: async () => '',
      } as any);

    fetchFake = sinon.fake((url: any, init: any) => fetchBehavior(url, init));
    sandbox.replace(globalThis as any, 'fetch', fetchFake);

    existsSyncSpy = sandbox.spy(fs, 'existsSync');
  });

  afterEach(() => {
    sandbox.restore();
    delete process.env.SITECORE;
    delete process.env.SITECORE_AUTH_CLIENT_ID;
    delete process.env.SITECORE_AUTH_CLIENT_SECRET;
    delete process.env.SITECORE_BUILD;
    delete process.env.SITECORE_RENDERINGHOST_NAME;
  });

  const runCommand = (scConfig: SitecoreConfig, extractFilesConfig: ExtractFilesConfig) => {
    const extract = extractFiles(extractFilesConfig);
    return extract({ scConfig });
  };

  it('should skip when not in deploy context', async () => {
    const debugStub = sandbox.stub(debug, 'common');
    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: '' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    delete process.env.SITECORE;
    delete process.env.SITECORE_AUTH_CLIENT_ID;
    delete process.env.SITECORE_AUTH_CLIENT_SECRET;
    delete process.env.SITECORE_BUILD;

    await runCommand(mockScConfig, {});

    expect(debugStub.calledOnce).to.be.true;
    expect(debugStub.firstCall.args[0]).to.equal('Skipping code extraction, not in deploy context');
  });

  it('should skip when code generation is opted out', async () => {
    const debugStub = sandbox.stub(debug, 'common');
    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: '' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    const scConfig = {
      ...mockScConfig,
      disableCodeGeneration: true,
    };

    await runCommand(scConfig, {});

    expect(debugStub.calledOnce).to.be.true;
    expect(debugStub.firstCall.args[0]).to.equal(
      'Skipping code extraction, code generation has been disabled'
    );
  });

  it('should use customValidateDeployContext', async () => {
    const debugStub = sandbox.stub(debug, 'common');
    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: '' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);
    const extractFilesConfig = {
      customValidateDeployContext: () => false,
    };

    await runCommand(mockScConfig, extractFilesConfig);

    expect(debugStub.calledOnce).to.be.true;
    expect(debugStub.firstCall.args[0]).to.equal('Skipping code extraction, not in deploy context');
  });

  it('should log when access token is empty', async () => {
    const consoleErrorStub = sandbox.stub(console, 'error');
    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: '' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    await runCommand(mockScConfig, {});

    expect(consoleErrorStub.calledOnce).to.be.true;
    expect(consoleErrorStub.firstCall.args[0]).to.equal(
      chalk.red(
        `Failed to get access token, aborting code extraction. ${ERROR_MESSAGES.CONTACT_SUPPORT}`
      )
    );
  });

  describe('deploy context detection', () => {
    let tokenStub: sinon.SinonStub;

    beforeEach(() => {
      // An empty token makes extraction stop right after authentication,
      // so a token request indicates that extraction was started
      tokenStub = sandbox.stub().resolves({ data: {}, accessToken: '' });
      sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => tokenStub);
      sandbox.stub(console, 'error');
      delete process.env.SITECORE;
      delete process.env.SITECORE_BUILD;
    });

    afterEach(() => {
      delete process.env.VERCEL;
      delete process.env.VERCEL_REGION;
      delete process.env.NETLIFY;
      delete process.env.BUILD_ID;
    });

    describe('when enabled is not set', () => {
      it('should run on SitecoreAI Deploy', async () => {
        process.env.SITECORE = 'true';
        process.env.SITECORE_BUILD = '0451';

        await runCommand(mockScConfig, {});

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should run on Vercel build', async () => {
        process.env.VERCEL = '1';

        await runCommand(mockScConfig, {});

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should not run on Vercel runtime', async () => {
        process.env.VERCEL = '1';
        process.env.VERCEL_REGION = 'iad1';
        sandbox.stub(console, 'log');

        await runCommand(mockScConfig, {});

        expect(tokenStub.called).to.be.false;
      });

      it('should run on Netlify build', async () => {
        process.env.NETLIFY = 'true';
        process.env.BUILD_ID = '123';

        await runCommand(mockScConfig, {});

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should skip and log a hint on unrecognized platform when client credentials are set', async () => {
        const debugStub = sandbox.stub(debug, 'common');
        const consoleLogStub = sandbox.stub(console, 'log');

        await runCommand(mockScConfig, {});

        expect(tokenStub.called).to.be.false;
        expect(debugStub.firstCall.args[0]).to.equal(
          'Skipping code extraction, not in deploy context'
        );
        expect(consoleLogStub.calledOnce).to.be.true;
        expect(consoleLogStub.firstCall.args[0]).to.include('`enabled` option of `extractFiles()`');
      });

      it('should skip without a hint on unrecognized platform when client credentials are not set', async () => {
        delete process.env.SITECORE_AUTH_CLIENT_ID;
        const consoleLogStub = sandbox.stub(console, 'log');

        await runCommand(mockScConfig, {});

        expect(tokenStub.called).to.be.false;
        expect(consoleLogStub.called).to.be.false;
      });

      it('should skip without a hint when customValidateDeployContext returns false', async () => {
        process.env.SITECORE = 'true';
        process.env.SITECORE_BUILD = '0451';
        const consoleLogStub = sandbox.stub(console, 'log');

        await runCommand(mockScConfig, { customValidateDeployContext: () => false });

        expect(tokenStub.called).to.be.false;
        expect(consoleLogStub.called).to.be.false;
      });

      it('should not let customValidateDeployContext widen the built-in detection', async () => {
        sandbox.stub(console, 'log');

        await runCommand(mockScConfig, { customValidateDeployContext: () => true });

        expect(tokenStub.called).to.be.false;
      });
    });

    describe('when enabled is set', () => {
      it('should run on unrecognized platform when enabled is true', async () => {
        await runCommand(mockScConfig, { enabled: true });

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should run on unrecognized platform when enabled function returns true', async () => {
        await runCommand(mockScConfig, { enabled: () => true });

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should skip on SitecoreAI Deploy when enabled is false', async () => {
        process.env.SITECORE = 'true';
        process.env.SITECORE_BUILD = '0451';
        const debugStub = sandbox.stub(debug, 'common');

        await runCommand(mockScConfig, { enabled: false });

        expect(tokenStub.called).to.be.false;
        expect(debugStub.firstCall.args[0]).to.equal(
          'Skipping code extraction, extraction has been disabled via `enabled` option'
        );
      });

      it('should skip on Vercel build when enabled function returns false', async () => {
        process.env.VERCEL = '1';

        await runCommand(mockScConfig, { enabled: () => false });

        expect(tokenStub.called).to.be.false;
      });

      it('should take precedence over customValidateDeployContext', async () => {
        await runCommand(mockScConfig, {
          enabled: true,
          customValidateDeployContext: () => false,
        });

        expect(tokenStub.calledOnce).to.be.true;
      });

      it('should skip when code generation is disabled', async () => {
        const debugStub = sandbox.stub(debug, 'common');

        await runCommand({ ...mockScConfig, disableCodeGeneration: true }, { enabled: true });

        expect(tokenStub.called).to.be.false;
        expect(debugStub.firstCall.args[0]).to.equal(
          'Skipping code extraction, code generation has been disabled'
        );
      });

      it('should abort with an error when client credentials are missing', async () => {
        delete process.env.SITECORE_AUTH_CLIENT_SECRET;

        await runCommand(mockScConfig, { enabled: true });

        expect(tokenStub.called).to.be.false;
        expect((console.error as sinon.SinonStub).firstCall.args[0]).to.include(
          'SITECORE_AUTH_CLIENT_ID and SITECORE_AUTH_CLIENT_SECRET'
        );
      });
    });
  });

  it('should catch exceptions from resolveImportFiles call', async () => {
    const appFolder = path.resolve(
      process.cwd(),
      './src/tools/codegen/test-data/extract-components/no-componentBuilder'
    );
    sandbox.stub(process, 'cwd').returns(appFolder);

    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: 'test-token' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    const consoleWarnStub = sandbox.stub(console, 'warn');

    await runCommand(mockScConfig, {});

    expect(fetchBearerTokenStub.calledOnce).to.be.true;
    expect(consoleWarnStub.calledOnce).to.be.true;
    const expectedPath = path.resolve(process.cwd(), './.sitecore/component-map.ts');

    const warnMessage = consoleWarnStub.firstCall.args[0];
    expect(warnMessage).to.include('Error during code extraction:');
    expect(warnMessage).to.include('Failed to find file');
    expect(warnMessage).to.include(expectedPath);
  });

  it('should call sendCode for each component path and package.json', async () => {
    const prevCwd = process.cwd();
    const appFolder = path.resolve(
      prevCwd,
      './src/tools/codegen/test-data/extract-components/regular-imports'
    );
    process.chdir(appFolder);

    try {
      const tokenStub = sandbox.stub().resolves({ accessToken: 'test-token' });
      sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => tokenStub);

      const consoleLogStub = sandbox.stub(console, 'log');

      await runCommand(mockScConfig, {});

      expect(tokenStub.calledOnce).to.equal(true);

      const logs = consoleLogStub.getCalls().map((c) => String(c.args[0]));
      expect(logs.some((m) => m.includes(chalk.green('Code extraction started')))).to.equal(true);

      const success = logs.find((m) => m.includes('Code extraction completed successfully'));
      expect(success, 'expected a success log').to.exist;

      expect(fetchFake.callCount).to.equal(3);

      const bodies = fetchFake.getCalls().map((call) => JSON.parse(call.args[1].body));

      const component1Path = path.resolve('./src/components/TestComponent.tsx');
      const component2Path = path.resolve('./src/components/TestComponent2.tsx');
      const packageJsonPath = path.resolve('./package.json');

      const names = bodies.map((b) => b.name).sort();
      expect(names).to.deep.equal(['TestComponent', 'Component1', 'package.json'].sort());

      bodies.forEach((b) => {
        expect(b.EnvironmentId).to.equal('ContentSDK');
        expect(b.labels).to.be.an('object');
      });

      const existsArgs = existsSyncSpy.getCalls().map((c) => String(c.args[0]).replace(/\\/g, '/'));
      const norm = (s: string) => s.replace(/\\/g, '/');
      expect(existsArgs.join('\n')).to.include(norm(component1Path));
      expect(existsArgs.join('\n')).to.include(norm(component2Path));
      expect(existsArgs.join('\n')).to.include(norm(packageJsonPath));
    } finally {
      process.chdir(prevCwd);
    }
  });

  it('should call sendCode for each component path and package.json', async () => {
    const appFolder = path.resolve(
      process.cwd(),
      './src/tools/codegen/test-data/extract-components/regular-imports'
    );
    sandbox.stub(process, 'cwd').returns(appFolder);

    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: 'test-token' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    const consoleLogStub = sandbox.stub(console, 'log');

    nock(SITECORE_EDGE_PLATFORM_URL_DEFAULT)
      .post('/mesh/push/api/v1/contentsdk/code/extracted')
      .reply(200)
      .persist();

    const component1Path = path.resolve(process.cwd(), './src/components/TestComponent.tsx');
    const component2Path = path.resolve(process.cwd(), './src/components/TestComponent2.tsx');
    const packageJsonPath = path.resolve(process.cwd(), './package.json');

    await runCommand(mockScConfig, {});

    expect(fetchBearerTokenStub.calledOnce).to.be.true;

    const msgs = normalizeMessages(consoleLogStub.getCalls().map((c) => c.args[0]));
    expect(msgs).to.include(chalk.green('Code extraction started'));
    expect(msgs).to.include(normalizePath(component1Path));
    expect(msgs).to.include(normalizePath(component2Path));
    expect(msgs).to.include(normalizePath(packageJsonPath));
  });

  it('should call sendCode for each component path and package.json when client component map present', async () => {
    const appFolder = path.resolve(
      process.cwd(),
      './src/tools/codegen/test-data/extract-components/with-client-map'
    );
    sandbox.stub(process, 'cwd').returns(appFolder);

    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: 'test-token' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    const consoleLogStub = sandbox.stub(console, 'log');

    nock(SITECORE_EDGE_PLATFORM_URL_DEFAULT)
      .post('/mesh/push/api/v1/contentsdk/code/extracted')
      .reply(200)
      .persist();

    const component2Path = path.resolve(process.cwd(), './src/components/TestComponent2.tsx');
    const component3Path = path.resolve(process.cwd(), './src/components/TestComponent3.tsx');
    const packageJsonPath = path.resolve(process.cwd(), './package.json');

    await runCommand(mockScConfig, {});

    expect(fetchBearerTokenStub.calledOnce).to.be.true;

    const msgs = normalizeMessages(consoleLogStub.getCalls().map((c) => c.args[0]));
    expect(msgs).to.include(chalk.green('Code extraction started'));
    expect(msgs).to.include(normalizePath(component2Path));
    expect(msgs).to.include(normalizePath(component3Path));
    expect(msgs).to.include(normalizePath(packageJsonPath));
  });

  it('should call sendCode for each component path and package.json when using named imports', async () => {
    const appFolder = path.resolve(
      process.cwd(),
      './src/tools/codegen/test-data/extract-components/named-imports'
    );
    sandbox.stub(process, 'cwd').returns(appFolder);

    const fetchBearerTokenStub = sandbox.stub().resolves({ data: {}, accessToken: 'test-token' });
    sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => fetchBearerTokenStub);

    const consoleLogStub = sandbox.stub(console, 'log');

    nock(SITECORE_EDGE_PLATFORM_URL_DEFAULT)
      .post('/mesh/push/api/v1/contentsdk/code/extracted')
      .reply(200)
      .persist();

    const component1Path = path.resolve(process.cwd(), './src/components/TestComponent.tsx');
    const component2Path = path.resolve(process.cwd(), './src/components/TestComponent2.tsx');
    const packageJsonPath = path.resolve(process.cwd(), './package.json');

    await runCommand(mockScConfig, {});

    expect(fetchBearerTokenStub.calledOnce).to.be.true;

    const msgs = normalizeMessages(consoleLogStub.getCalls().map((c) => c.args[0]));
    expect(msgs).to.include(chalk.green('Code extraction started'));
    expect(msgs).to.include(normalizePath(component1Path));
    expect(msgs).to.include(normalizePath(component2Path));
    expect(msgs).to.include(normalizePath(packageJsonPath));
  });

  describe('renderingHost label', () => {
    const prevCwd = process.cwd();
    const mockComponentMapPath = './src/tools/codegen/test-data/extract-components/regular-imports';
    const appFolder = path.resolve(prevCwd, mockComponentMapPath);

    beforeEach(() => {
      process.chdir(appFolder);

      const tokenStub = sandbox.stub().resolves({ accessToken: 'test-token' });
      sandbox.replaceGetter(auth, 'clientCredentialsFlow', () => tokenStub);
    });

    afterEach(() => {
      process.chdir(prevCwd);
    });

    it('should include renderingHost label when env variable is set', async () => {
      await runCommand(mockScConfig, {});

      expect(fetchFake.callCount).to.equal(3);

      const bodies = fetchFake.getCalls().map((call) => JSON.parse(call.args[1].body));

      bodies.forEach(({ labels: { renderingHost } }) => {
        expect(renderingHost).to.equal(RENDERINGHOST_NAME);
      });
    });

    it('should not include renderingHost label when env variable is not set', async () => {
      delete process.env.SITECORE_RENDERINGHOST_NAME;

      await runCommand(mockScConfig, {});

      expect(fetchFake.callCount).to.equal(3);

      const bodies = fetchFake.getCalls().map((call) => JSON.parse(call.args[1].body));

      bodies.forEach(({ labels: { renderingHost } }) => {
        expect(renderingHost).to.be.undefined;
      });
    });
  });
});
