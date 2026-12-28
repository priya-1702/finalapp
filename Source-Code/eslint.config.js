const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  { ignores: ['node_modules/**', '.expo/**', 'dist/**', 'android/**', 'ios/**'] },
  ...expoConfig,
  // eslint-plugin-import's TypeScript resolver does not support the TypeScript 6
  // API required by Expo SDK 58; tsc --noEmit validates module resolution instead.
  {
    rules: {
      'import/no-unresolved': 'off',
      'import/namespace': 'off',
      'import/no-duplicates': 'off',
    },
  },
]);
