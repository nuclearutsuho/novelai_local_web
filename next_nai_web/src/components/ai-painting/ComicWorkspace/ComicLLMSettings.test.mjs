import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./ComicLLMSettings.js', import.meta.url), 'utf8');
const workspace = readFileSync(new URL('./ComicWorkspace.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../../../app/main/page.js', import.meta.url), 'utf8');
const painting = readFileSync(new URL('../AIPaintingPage.js', import.meta.url), 'utf8');

test('托管版设置只引导到 Studio，不收集密钥或调用外部文字模型', () => {
  assert.match(source, /请从 Studio 使用漫画功能/);
  assert.doesNotMatch(source, /apiClient|fetch\s*\(|apiKey|TextField|\/comic\/llm/);
  assert.match(source, /onClick=\{onClose\}/);
  assert.match(source, /disabled=\{disabled\}/);
});

test('漫画设置源码独立于未跟踪参考文件，托管入口不启用本地漫画工作区', () => {
  assert.match(workspace, /import ComicLLMSettings from '\.\/ComicLLMSettings'/);
  assert.doesNotMatch(workspace, /upstream-v203|\/comic\/llm-settings|llmSettings=/);
  assert.doesNotMatch(main, /import\s+ComicWorkspace\b|[\x27\x22][^\x27\x22]*\/ComicWorkspace(?:\/ComicWorkspace)?[\x27\x22]|<ComicWorkspace/);
  assert.doesNotMatch(painting, /import\s+ComicWorkspace\b|[\x27\x22][^\x27\x22]*\/ComicWorkspace(?:\/ComicWorkspace)?[\x27\x22]|<ComicWorkspace/);
});
