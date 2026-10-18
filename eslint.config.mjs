import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['work/**', 'dist/**', 'node_modules/**'] },
  ...tseslint.configs.recommended,
  { files: ['tools/phase1/*.mjs', 'tools/phase2/*.mjs', 'tools/phase3/*.mjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
);
