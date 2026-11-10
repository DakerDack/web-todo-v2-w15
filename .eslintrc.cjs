module.exports = {
  root: true,
  env: { browser: true, es2021: true },
  ignorePatterns: ['dist/', 'node_modules/', 'coverage/'],
  overrides: [
    {
      files: ['**/*.ts', '**/*.tsx'],
      parser: '@typescript-eslint/parser',
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      plugins: ['@typescript-eslint'],
      extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
      rules: {
        complexity: ['warn', 10],
        'max-depth': ['warn', 3],
        '@typescript-eslint/no-explicit-any': 'error',
      },
    },
  ],
};
