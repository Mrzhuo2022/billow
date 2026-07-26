# i18n 国际化系统

> **注意**：字典与翻译器的唯一来源是共享包 `packages/i18n`（`@billow/i18n`），Web 与 Mobile 共用。
> 本目录的 `index.ts` 仅做 re-export，保持 `@/i18n` 导入路径兼容。修改文案请编辑
> `packages/i18n/src/locales/{zh,en}.json`，然后运行 `pnpm i18n:check`。

## 📁 文件结构

```
apps/web/i18n/
├── index.ts           # re-export 自 @billow/i18n

packages/i18n/src/
├── index.ts           # 翻译系统核心逻辑
├── locales/
│   ├── zh.json        # 简体中文翻译
│   └── en.json        # 英文翻译（默认）
```

## 🌐 支持的语言

- **简体中文** (`zh`) - `locales/zh.json`
- **English** (`en`) - `locales/en.json` (默认 fallback)

## 📝 翻译文件格式

所有翻译文件使用标准 JSON 格式，结构如下：

```json
{
  "common": {
    "cancel": "取消",
    "save": "保存"
  },
  "home": {
    "title": "首页",
    "description": "欢迎回来"
  }
}
```

### 变量替换

支持使用 `{{variableName}}` 语法进行变量替换：

```json
{
  "home": {
    "greeting": "你好，{{name}}！",
    "itemCount": "共 {{count}} 项"
  }
}
```

## 🔧 使用方法

### 1. 基础用法

```typescript
import { createTranslator } from '@/i18n';
import { useCurrency } from '@/hooks/use-currency';

function MyComponent() {
  const { language } = useCurrency();
  const translate = useMemo(() => createTranslator(language), [language]);
  
  const translateHome = (key, fallback, replacements) => 
    translate('home', key, fallback, replacements);
  
  return <h1>{translateHome('title', 'Subscriptions')}</h1>;
}
```

### 2. 带变量替换

```typescript
const message = translateHome(
  'greeting',
  'Hello, {{name}}!',
  { name: 'Alice' }
);
// 中文: "你好，Alice！"
// 英文: "Hello, Alice!"
```

### 3. 类型安全

`createTranslator` 提供完整的 TypeScript 类型支持：

```typescript
// ✅ 类型安全的 section 和 key
translate('home', 'title', 'Subscriptions');

// ❌ TypeScript 会报错（不存在的 section）
translate('invalidSection', 'key', 'fallback');

// ❌ TypeScript 会报错（不存在的 key）
translate('home', 'invalidKey', 'fallback');
```

## 📦 类型定义

```typescript
export type TranslationSection = keyof Dictionary;
export type TranslationKeys<TSection extends TranslationSection> = 
  keyof Dictionary[TSection];

export const createTranslator: (language: string) => <
  TSection extends TranslationSection,
  TKey extends TranslationKeys<TSection>
>(
  section: TSection,
  key: TKey,
  fallback: string,
  replacements?: Record<string, string | number>
) => string;
```

## ✨ 特性

### 1. 自动 Fallback

如果指定语言的翻译不存在，自动回退到英文：

```typescript
createTranslator('fr'); // 法语不存在，使用英文
```

### 2. 命名空间隔离

翻译按功能模块分组（section），避免键名冲突：

- `common` - 通用文本（按钮、状态等）
- `home` - 首页相关
- `analytics` - 分析页面
- `profile` - 个人中心
- `notification` - 通知文本
- `navigation` - 导航菜单
- `renewalLabels` - 续费周期标签

### 3. 变量替换

支持多个变量和不同类型：

```typescript
translate(
  'analytics',
  'activeMixValue',
  '{{essentialCount}} essential • {{optionalCount}} optional',
  { essentialCount: 5, optionalCount: 12 }
);
// "5 个核心订阅 • 12 个普通订阅"
```

## 🔄 添加新语言

1. 在 `locales/` 下创建新的 JSON 文件，如 `ja.json`（日语）
2. 复制 `en.json` 的结构并翻译
3. 在 `index.ts` 中注册：

```typescript
import jaTranslations from "./locales/ja.json";

const locales: Record<string, Dictionary> = {
  zh: zhTranslations,
  en: enTranslations,
  ja: jaTranslations, // 新增
};
```

## ✏️ 添加新翻译键

1. 在 `en.json` 和 `zh.json` 中同步添加新键
2. TypeScript 会自动推断新的类型
3. 无需手动更新类型定义

**示例**：

```json
// en.json
{
  "home": {
    "newFeature": "New Feature: {{name}}"
  }
}

// zh.json
{
  "home": {
    "newFeature": "新功能：{{name}}"
  }
}
```

使用：

```typescript
translateHome('newFeature', 'New Feature: {{name}}', { name: 'AI Assistant' });
```

## 🎯 最佳实践

### 1. 保持 Fallback 一致

Fallback 应该与英文翻译保持一致：

```typescript
// ✅ 推荐
translate('home', 'title', 'Subscriptions');

// ❌ 不推荐（fallback 与实际英文不符）
translate('home', 'title', 'My Subs');
```

### 2. 使用语义化的键名

```json
// ✅ 推荐
{
  "toastMarkedPaid": "已标记为已续费",
  "countdownDueToday": "今天到期"
}

// ❌ 不推荐
{
  "msg1": "已标记为已续费",
  "txt2": "今天到期"
}
```

### 3. 合理使用变量

```json
// ✅ 推荐（复用模板）
{
  "itemCount": "共 {{count}} 项"
}

// ❌ 不推荐（重复翻译）
{
  "oneItem": "共 1 项",
  "twoItems": "共 2 项",
  "threeItems": "共 3 项"
}
```

### 4. 翻译文件同步

每次修改翻译时，确保所有语言文件保持相同的键结构：

```bash
# 检查键是否一致（可选脚本）
node scripts/check-i18n-keys.js
```

## 🐛 常见问题

### Q: 为什么使用 JSON 而不是 TypeScript？

**A**: JSON 格式的优势：
- ✅ 标准化，易于与翻译工具集成
- ✅ 可以动态加载，支持懒加载
- ✅ 更易于非开发人员编辑
- ✅ 支持导入/导出到翻译平台（如 Crowdin、Phrase）

### Q: 如何处理复数形式？

**A**: 目前通过不同的键处理：

```json
{
  "countdownOverdueSingle": "已逾期 1 天",
  "countdownOverduePlural": "已逾期 {{days}} 天"
}
```

使用时判断：

```typescript
const message = days === 1
  ? translateHome('countdownOverdueSingle', '1 day overdue')
  : translateHome('countdownOverduePlural', '{{days}} days overdue', { days });
```

### Q: 可以嵌套变量吗？

**A**: 不支持。如需复杂逻辑，在代码中组合：

```typescript
// ❌ 不支持
"message": "你有 {{count}} 个{{type}}订阅"

// ✅ 推荐
const type = translateCommon('essentialChip', 'Essential');
const message = `你有 ${count} 个${type}订阅`;
```

## 📚 参考

- **变量替换语法**: `{{variableName}}`
- **支持的变量类型**: `string | number`
- **默认语言**: `en` (English)
- **类型推断**: 基于 `zh.json` 的结构自动生成

---

**最后更新**: 2025-09-30  
**维护者**: Billow Development Team
