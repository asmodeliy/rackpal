export default [
  {
    files: ['src/**/*.js', '{tools,site}/**/*.{js,mjs}', 'test/**/*.js'],
    rules: {
      'no-unused-vars': ['error', { args: 'none' }],
      'one-var': ['error', 'never'],
      'prefer-const': 'error',
    },
  },
];
