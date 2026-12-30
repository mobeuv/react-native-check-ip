const reactNativeConfig = require('@react-native/eslint-config/flat');
const prettierPlugin = require('eslint-plugin-prettier/recommended');

module.exports = [
  {
    ignores: [
      'lib/**',
      'node_modules/**',
      'example/node_modules/**',
      'example/android/**',
      'example/ios/**',
      'example/.expo/**',
      'coverage/**',
    ],
  },
  ...reactNativeConfig,
  prettierPlugin,
];
