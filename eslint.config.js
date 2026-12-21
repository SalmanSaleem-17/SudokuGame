// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Some phones report a window size that differs from the one the app is laid out in, which
    // once pushed the board off the screen. Layouts take their size from src/ui/viewport instead.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: 'react-native',
          importNames: ['useWindowDimensions', 'Dimensions'],
          message: 'Use useViewport or useFontScale from src/ui/viewport: the reported window size is wrong on some phones.',
        }],
      }],
    },
  },
]);
