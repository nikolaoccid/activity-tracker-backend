// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettier from 'eslint-plugin-prettier/recommended';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage', '.pgdata'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  eslintPluginPrettier,
  {
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: true },
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      // `any` needs an inline `eslint-disable-next-line` with the reason.
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },
  {
    // Configuration is read in one place; everything else receives it by injection.
    files: ['src/**/*.ts'],
    ignores: ['src/common/config/**'],
    rules: { 'no-process-env': 'error' },
  },
  {
    files: ['scripts/**/*.{ts,js}', 'test/**/*.{ts,js}'],
    rules: { 'no-console': 'off', '@typescript-eslint/no-require-imports': 'off' },
  },
);
