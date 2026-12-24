import debug from '../debug';
import type { CoreContext, InitContentSdkParams } from './types';
import { initPlugins, resolveCoreContextConfig } from './helpers';
import { Plugin } from './types';
import { ERROR_MESSAGES } from '../constants';

type ContentSdkScope = { context?: CoreContext };

interface ContentSdkScopeStorage {
  run<R>(store: ContentSdkScope, fn: () => R): R;
  getStore(): ContentSdkScope | undefined;
}

// Module-level context used outside of a request scope (e.g. in the browser)
let coreContext: CoreContext | undefined;
let scopeStorage: ContentSdkScopeStorage | undefined;

type AsyncLocalStorageCtor = new () => ContentSdkScopeStorage;

/**
 * Lazily creates the scope storage from the runtime-provided `AsyncLocalStorage`: the global one
 * (Next.js, Edge runtime) or Node's built-in module. `node:async_hooks` is not imported statically
 * so the package stays browser-safe.
 * @returns {ContentSdkScopeStorage | undefined} The scope storage, if supported by the runtime.
 */
function resolveScopeStorage(): ContentSdkScopeStorage | undefined {
  if (!scopeStorage) {
    const runtime = globalThis as {
      AsyncLocalStorage?: AsyncLocalStorageCtor;
      process?: {
        getBuiltinModule?: (id: string) => { AsyncLocalStorage?: AsyncLocalStorageCtor } | undefined;
      };
    };
    const Ctor =
      runtime.AsyncLocalStorage ??
      runtime.process?.getBuiltinModule?.('node:async_hooks')?.AsyncLocalStorage;
    if (typeof Ctor === 'function') scopeStorage = new Ctor();
  }

  return scopeStorage;
}

/**
 * Runs `fn` in an isolated Content SDK scope. `initContentSdk()` and `getCoreContext()` called
 * within `fn` (including across `await`) use a context bound to this scope instead of the
 * module-level one, so concurrent server requests cannot read each other's context.
 * Use it on the server around per-request initialization and every call that relies on it.
 * Falls back to the module-level context when `AsyncLocalStorage` is not available in the runtime.
 * @param {() => T} fn - The function to run within the scope.
 * @returns {T} The result of `fn`.
 * @public
 */
export function runWithContentSdkScope<T>(fn: () => T): T {
  const storage = resolveScopeStorage();
  if (!storage) {
    debug.init('AsyncLocalStorage is not available, Content SDK scope is not isolated');
    return fn();
  }

  return storage.run({}, fn);
}

/**
 * Retrieves the current core context.
 * Within `runWithContentSdkScope()` it returns the context initialized in that scope.
 * @returns {CoreContext} The current core context object.
 * @internal
 */
export function getCoreContext(): CoreContext {
  const scope = scopeStorage?.getStore();
  const context = scope ? scope.context : coreContext;
  if (!context) throw new Error(ERROR_MESSAGES.IE_002);

  return context;
}

/**
 * Initializes the Content SDK with the provided params.
 * @param {InitContentSdkParams} params - The initialization params including config and plugins.
 * @returns A promise that resolves when initialization is complete.
 * @public
 */
export async function initContentSdk(params: InitContentSdkParams): Promise<void> {
  debug.init('Initializing Content SDK with params:', params);
  const { config, plugins } = params;

  const resolvedConfig = resolveCoreContextConfig(config);

  if (plugins.length === 0) debug.init('No plugins provided to the plugins array');

  const context: CoreContext = {
    config: resolvedConfig,
    plugins: new Map<string, Plugin>(),
    readyPromise: null,
  };

  for (const plugin of plugins) {
    context.plugins.set(plugin.name, plugin);
  }

  const scope = scopeStorage?.getStore();
  if (scope) scope.context = context;
  else coreContext = context;

  debug.init(`Registered ${context.plugins.size} plugins`);
  context.readyPromise = initPlugins(context.plugins);

  await context.readyPromise;

  debug.init('Content SDK initialization complete');
}
