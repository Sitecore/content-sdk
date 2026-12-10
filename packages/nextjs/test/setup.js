const consumerReactEntry = require.resolve('react');
const workspaceReactEntry = require.resolve('../../react/node_modules/react');

require(consumerReactEntry);
require.cache[workspaceReactEntry] = require.cache[consumerReactEntry];

require('ts-node/register/transpile-only');
require('../src/tests/request.ts');
require('../src/tests/jsdom-setup.ts');
