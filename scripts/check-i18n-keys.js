#!/usr/bin/env node

/**
 * 检查所有翻译文件的键是否一致
 * 用法: node scripts/check-i18n-keys.js
 */

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '../packages/i18n/src/locales');
const COLORS = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(color, message) {
  console.log(`${COLORS[color]}${message}${COLORS.reset}`);
}

function getAllKeys(obj, prefix = '') {
  const keys = [];
  
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null) {
      keys.push(...getAllKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  
  return keys;
}

function main() {
  log('cyan', '\n🌐 检查 i18n 翻译文件键一致性\n');
  
  // 读取所有翻译文件
  const files = fs.readdirSync(LOCALES_DIR)
    .filter(file => file.endsWith('.json'));
  
  if (files.length === 0) {
    log('red', '❌ 未找到翻译文件！');
    process.exit(1);
  }
  
  log('cyan', `📁 找到 ${files.length} 个翻译文件: ${files.join(', ')}\n`);
  
  // 加载所有翻译
  const translations = {};
  for (const file of files) {
    const locale = path.basename(file, '.json');
    const filePath = path.join(LOCALES_DIR, file);
    translations[locale] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  }
  
  // 获取所有键
  const allKeys = {};
  for (const [locale, content] of Object.entries(translations)) {
    allKeys[locale] = new Set(getAllKeys(content));
    log('cyan', `  ${locale}.json: ${allKeys[locale].size} 个键`);
  }
  
  console.log();
  
  // 比较键
  const locales = Object.keys(allKeys);
  const baseLocale = locales[0];
  const baseKeys = allKeys[baseLocale];
  
  let hasErrors = false;
  
  for (let i = 1; i < locales.length; i++) {
    const locale = locales[i];
    const currentKeys = allKeys[locale];
    
    // 缺失的键
    const missingKeys = [...baseKeys].filter(key => !currentKeys.has(key));
    if (missingKeys.length > 0) {
      hasErrors = true;
      log('red', `❌ ${locale}.json 缺失以下键 (相比 ${baseLocale}.json):`);
      missingKeys.forEach(key => log('red', `   - ${key}`));
      console.log();
    }
    
    // 多余的键
    const extraKeys = [...currentKeys].filter(key => !baseKeys.has(key));
    if (extraKeys.length > 0) {
      hasErrors = true;
      log('yellow', `⚠️  ${locale}.json 有多余的键 (相比 ${baseLocale}.json):`);
      extraKeys.forEach(key => log('yellow', `   - ${key}`));
      console.log();
    }
  }
  
  if (!hasErrors) {
    log('green', '✅ 所有翻译文件的键完全一致！');
    log('green', `   共 ${baseKeys.size} 个键\n`);
  } else {
    log('red', '\n❌ 检测到不一致！请修复后重试。\n');
    process.exit(1);
  }
}

main();
