/* eslint-disable jsdoc/require-jsdoc */
import chalk from 'chalk';
import {
  ExtractedFile,
  ExtractedFileType,
  resolveComponentImportFiles,
  sendCode,
  validateDeployContext,
  readNamedExports,
} from './utils';
import { SitecoreConfig } from './../../config';
import { auth } from '@sitecore-content-sdk/core/node-tools';
import { debug, constants } from '@sitecore-content-sdk/core';
import path from 'path';
import fs from 'fs';

const { ERROR_MESSAGES } = constants;

/**
 * Configuration for the {@link extractFiles} build command.
 * @public
 */
export type ExtractFilesConfig = {
  componentMapPath?: string;
  clientComponentMapPath?: string;
  /**
   * Controls whether code extraction runs in the current build.
   *
   * - When omitted (default), extraction runs only when the build is detected as a
   * SitecoreAI Deploy, Vercel or Netlify deployment.
   * - When provided, it replaces that detection, so extraction can run on any CI/CD
   * platform (e.g. Azure DevOps, GitHub Actions, Jenkins) or be turned off explicitly.
   *
   * Prefer deriving the value from a CI environment variable rather than hard-coding `true`,
   * otherwise local builds with client credentials configured will extract code as well.
   * `disableCodeGeneration` in the Sitecore config still takes precedence.
   * @example
   * extractFiles({ enabled: process.env.CI === 'true' })
   * @example
   * extractFiles({ enabled: () => !!process.env.TF_BUILD })
   */
  enabled?: boolean | (() => boolean);
  /**
   * Additional check that can only further restrict the built-in deploy context detection.
   * Ignored when `enabled` is set.
   * @deprecated Use `enabled` instead.
   */
  customValidateDeployContext?: () => boolean;
  /**
   * Optional hook to gather additional source files a resolved component references
   * externally (e.g. Angular `templateUrl` / `styleUrls`). Called once per resolved
   * component file; each returned file is dispatched to the mesh endpoint alongside it.
   */
  gatherCompanionFiles?: (componentFilePath: string, componentKey: string) => ExtractedFile[];
};

/**
 * Extracts components from the app folder and sends them to XMCloud.
 * @param {ExtractFilesConfig} args - Config for components extraction
 * @public
 */
export let extractFiles = _extractFiles;

// mock setup for unit tests to make sinon happy and mock-able with esbuild/tsx
// https://sinonjs.org/how-to/typescript-swc/
// This, plus the `_` names make the exports writable for sinon
export const unitMocks = {
  set extractFiles(mockImplementation) {
    extractFiles = mockImplementation;
  },
  get extractFiles() {
    return _extractFiles;
  },
};

function _extractFiles(args: ExtractFilesConfig = {}) {
  const authParams = {
    clientId: process.env.SITECORE_AUTH_CLIENT_ID || '',
    clientSecret: process.env.SITECORE_AUTH_CLIENT_SECRET || '',
    authority: process.env.SITECORE_AUTH_AUTHORITY,
    audience: process.env.SITECORE_AUTH_AUDIENCE,
  };
  const renderingHost = process.env.SITECORE_RENDERINGHOST_NAME;

  return async ({ scConfig }: { scConfig: SitecoreConfig }) => {
    if (!scConfig) {
      throw new Error(ERROR_MESSAGES.MV_008);
    }

    if (args.enabled === undefined) {
      if (
        (args.customValidateDeployContext && !args.customValidateDeployContext()) ||
        !validateDeployContext()
      ) {
        debug.common('Skipping code extraction, not in deploy context');
        // Client credentials hint that extraction is expected, but the platform was not recognized
        if (authParams.clientId && !args.customValidateDeployContext) {
          console.log(
            chalk.yellow(
              'Code extraction skipped: build environment was not detected as a SitecoreAI Deploy, Vercel or Netlify deployment. To run it on other platforms, set the `enabled` option of `extractFiles()`.'
            )
          );
        }
        return;
      }
    } else if (!(typeof args.enabled === 'function' ? args.enabled() : args.enabled)) {
      debug.common('Skipping code extraction, extraction has been disabled via `enabled` option');
      return;
    }
    if (scConfig.disableCodeGeneration) {
      debug.common('Skipping code extraction, code generation has been disabled');
      return;
    }
    if (args.enabled !== undefined && (!authParams.clientId || !authParams.clientSecret)) {
      console.error(
        chalk.red(
          'Code extraction aborted: SITECORE_AUTH_CLIENT_ID and SITECORE_AUTH_CLIENT_SECRET environment variables must be set.'
        )
      );
      return;
    }

    console.log(chalk.green('Code extraction started'));

    const basePath = process.cwd();

    try {
      // Use Edge Platform mesh endpoint - staging is ready, prod QA in progress
      const targetUrl = scConfig.api.edge.edgeUrl;
      const { accessToken } = await auth.clientCredentialsFlow(authParams);
      if (!accessToken) {
        console.error(
          chalk.red(
            `Failed to get access token, aborting code extraction. ${ERROR_MESSAGES.CONTACT_SUPPORT}`
          )
        );
        return;
      }

      // Resolve files from component-map
      const resolvedImports = await resolveComponentImportFiles(basePath, args.componentMapPath);

      const clientComponentMapPath =
        args.clientComponentMapPath || '.sitecore/component-map.client.ts';
      const absClientMapPath = path.isAbsolute(clientComponentMapPath)
        ? clientComponentMapPath
        : path.resolve(basePath, clientComponentMapPath);
      const exists = fs.existsSync(absClientMapPath);
      if (exists) {
        resolvedImports.push(...(await resolveComponentImportFiles(basePath, absClientMapPath)));
      }

      const fileDispatches: Promise<string | null>[] = [];

      for (const { componentKey, filePath, fileType } of resolvedImports) {
        let extraLabels: Record<string, unknown> | undefined;

        // return an array of export names (e.g., ['Default','Cooler'])
        const variantNames = readNamedExports(filePath);

        extraLabels = {
          ...(variantNames.length ? { variantNames } : {}),
          ...(renderingHost ? { renderingHost } : {}),
        };

        fileDispatches.push(
          sendCode({
            file: {
              labels: extraLabels,
              name: componentKey,
              path: filePath,
              type: fileType,
            },
            targetUrl,
            token: accessToken,
          })
        );

        // Companion files referenced externally by the component (e.g. Angular templates/styles)
        const companions = args.gatherCompanionFiles?.(filePath, componentKey) ?? [];
        for (const companion of companions) {
          fileDispatches.push(
            sendCode({
              file: {
                ...companion,
                labels: {
                  ...(companion.labels || {}),
                  ...(renderingHost ? { renderingHost } : {}),
                },
              },
              targetUrl,
              token: accessToken,
            })
          );
        }
      }

      fileDispatches.push(
        sendCode({
          file: {
            ...(renderingHost ? { labels: { renderingHost } } : {}),
            name: 'package.json',
            path: path.resolve(basePath, './package.json'),
            type: ExtractedFileType.PackageJson,
          },
          targetUrl,
          token: accessToken,
        })
      );

      const files = await Promise.all(fileDispatches);
      console.log(
        chalk.green(
          `Code extraction completed successfully, files extracted:\r\n${files
            .filter((file) => file !== null)
            .join('\r\n')}`
        )
      );
    } catch (error) {
      console.warn(
        chalk.yellow(
          `Error during code extraction:`,
          error,
          error.stack,
          ERROR_MESSAGES.CONTACT_SUPPORT
        )
      );
    }
  };
}
