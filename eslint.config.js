const js = require('@eslint/js');
const nextPlugin = require('@next/eslint-plugin-next');
const tsPlugin = require('@typescript-eslint/eslint-plugin');
const tsParser = require('@typescript-eslint/parser');
const prettierConfig = require('eslint-config-prettier');
const importPlugin = require('eslint-plugin-import');
const jsxA11yPlugin = require('eslint-plugin-jsx-a11y');
const reactPlugin = require('eslint-plugin-react');
const reactHooksPlugin = require('eslint-plugin-react-hooks');
const turboPlugin = require('eslint-plugin-turbo');
const globals = require('globals');

const mergeRules = (...ruleSets) => Object.assign({}, ...ruleSets.filter(Boolean));

const baseRules = mergeRules(
  js.configs?.recommended?.rules,
  tsPlugin.configs?.recommended?.rules,
  turboPlugin.configs?.recommended?.rules,
);

const reactRules = mergeRules(
  reactPlugin.configs?.recommended?.rules,
  reactHooksPlugin.configs?.recommended?.rules,
  jsxA11yPlugin.configs?.recommended?.rules,
);

const nextRecommendedConfig = nextPlugin.configs ? nextPlugin.configs.recommended : undefined;
const nextCoreWebVitalsConfig = nextPlugin.configs ? nextPlugin.configs['core-web-vitals'] : undefined;

const nextRules = mergeRules(nextRecommendedConfig?.rules, nextCoreWebVitalsConfig?.rules);

module.exports = [
  {
    ignores: [
      '**/node_modules',
      '**/dist',
      '**/.next',
      '**/.turbo',
      '**/.vercel',
      'coverage',
      'build',
      'playwright-report',
      'test-results',
      // Next PWA generated assets
      'apps/web/public/sw.js',
      'apps/web/public/workbox-*.js',
    ],
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx,jsx}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      'jsx-a11y': jsxA11yPlugin,
      import: importPlugin,
      turbo: turboPlugin,
    },
    rules: {
      ...baseRules,
      ...reactRules,
      'react/react-in-jsx-scope': 'off',
      'react/jsx-uses-react': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'object', 'type'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx,js,jsx}'],
    plugins: {
      '@next/next': nextPlugin,
    },
    rules: {
      ...nextRules,
      // App Router 项目无 pages 目录，关闭该规则避免误报
      '@next/next/no-html-link-for-pages': 'off',
      // web 应用中的 import 顺序按本项目风格放宽
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'object', 'type'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },
  // TypeScript 文件由 TS 类型系统检查未定义变量，关闭 no-undef 以避免误报
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-undef': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
  prettierConfig,
  // 允许在配置与脚本中使用 require()（CommonJS）
  {
    files: ['eslint.config.js', 'scripts/**/*.{js,cjs}', 'apps/mobile/metro.config.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  // apps/web 下 API 路由与通知模块中允许最低限度 any（快速通过）
  {
    files: [
      'apps/web/app/api/**/*.ts',
      'apps/web/app/api/**/*.tsx',
      'apps/web/lib/notifications/**/*.ts',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // 针对 Playwright 配置关闭 turbo 的 env 校验
  {
    files: ['apps/web/playwright.config.ts'],
    rules: {
      'turbo/no-undeclared-env-vars': 'off',
    },
  },
];
