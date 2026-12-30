import globals from 'globals';
export default [
  {
    files: ['src/**/*.js', 'testes/*.js', 'ferramentas/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-unreachable': 'error'
    }
  }
];
