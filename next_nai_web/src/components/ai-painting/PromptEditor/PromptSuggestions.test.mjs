import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const { code } = require('next/dist/build/swc').transformSync(
  readFileSync(new URL('./PromptSuggestions.js', import.meta.url), 'utf8'), {
    filename: 'PromptSuggestions.js',
    jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  },
);

test('候选菜单同时展示英文与译名，旧响应缺少译名时仍展示候选', () => {
  // 用普通 DOM 渲染弹层内容，避免服务端渲染时 Popper 因没有浏览器锚点而不挂载。
  const display = ({ children, role, component = 'div' }) => React.createElement(component, { role }, children);
  const dependencies = {
    '@mui/material': new Proxy({}, { get: () => display }),
    '@mui/icons-material/Close': () => null,
    '@/i18n/I18nProvider': { useI18n: () => ({ t: key => key.split('.').at(-1) }) },
  };
  const testModule = { exports: {} };
  runInNewContext(code, { module: testModule, exports: testModule.exports, require: id => dependencies[id] ?? require(id) });
  const result = renderToStaticMarkup(React.createElement(testModule.exports.default, {
    suggestions: {
      open: true,
      tags: [{ name: 'long hair', translation: '长发' }, { name: 'hairband' }],
    },
  }));
  assert.match(result, /role="option"><div>long hair<\/div><div>长发<\/div>/);
  assert.match(result, /role="option"><div>hairband<\/div><div>noTagTranslation<\/div>/);
});
