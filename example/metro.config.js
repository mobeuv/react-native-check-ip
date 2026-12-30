const path = require('path');
const { getDefaultConfig } = require('@expo/metro-config');

const root = path.resolve(__dirname, '..');

const config = getDefaultConfig(__dirname);

// npm workspaces hoists dependencies to the repository root, so Metro needs
// to watch the root and resolve modules from both node_modules folders.
config.watchFolders = [root];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(root, 'node_modules'),
];

module.exports = config;
