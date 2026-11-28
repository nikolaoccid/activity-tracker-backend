module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'plugin:@typescript-eslint/recommended',
    // Must stay last: turns formatting differences into lint errors.
    'plugin:prettier/recommended',
  ],
  plugins: ['simple-import-sort'],
  parserOptions: {
    ecmaVersion: 2018,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/explicit-function-return-type': 'off',
    // `any` needs an inline `eslint-disable-next-line` with the reason.
    '@typescript-eslint/no-explicit-any': 'error',
    'no-console': 'error',
    'simple-import-sort/imports': 'error',
    'simple-import-sort/exports': 'error',
  },
  overrides: [
    {
      // Configuration is read in one place; everything else receives it by injection.
      files: ['src/**/*.ts'],
      excludedFiles: ['src/common/config/**'],
      rules: { 'no-process-env': 'error' },
    },
    {
      files: ['scripts/**/*.ts', 'test/**/*.ts'],
      rules: { 'no-console': 'off' },
    },
  ],
};
