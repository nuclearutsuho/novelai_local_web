import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseConnection, createScopedStorage } from './userStorage.mjs';
import { DEFAULT_DOWNLOAD_SETTINGS, publishDownloadSettings, resolveDownloadSettings, syncDownloadSettings } from './downloadSettings.mjs';
import { createAutoDownloadQueue } from './autoDownloadQueue.mjs';
import { generateFileName } from '../components/ai-painting/tools/ImageTools/ImageSaveUtils.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('启动不依赖设置页：服务端覆盖、同用户缓存兜底、换号拒绝迟到响应', async () => {
  const localStorage = storage(), sessionStorage = storage(), events = [];
  globalThis.window = { localStorage, sessionStorage, dispatchEvent: event => events.push(event) };
  try {
    chooseConnection('studio', 1);
    localStorage.setItem('studio:1:autoSaveEnabled', 'true');
    localStorage.setItem('studio:1:fileNamePrefix', 'first');
    await syncDownloadSettings({ getLocalSettings: async () => ({ autoSaveEnabled: false, namingMethod: 'localDateTime' }) });
    assert.deepEqual(events.at(-1).detail, { autoSaveEnabled: false, fileNamePrefix: 'first', namingMethod: 'datetime' });
    assert.equal(localStorage.getItem('studio:1:autoSaveEnabled'), 'false');
    let finish;
    const pending = syncDownloadSettings({ getLocalSettings: () => new Promise(resolve => { finish = resolve; }) });
    chooseConnection('studio', 2);
    finish({ autoSaveEnabled: true });
    assert.equal(await pending, false);
    assert.deepEqual(resolveDownloadSettings(), DEFAULT_DOWNLOAD_SETTINGS);
    publishDownloadSettings({ ...DEFAULT_DOWNLOAD_SETTINGS, autoSaveEnabled: true });
    assert.equal(localStorage.getItem('studio:2:autoSaveEnabled'), 'true');
    publishDownloadSettings(DEFAULT_DOWNLOAD_SETTINGS);
    assert.equal(localStorage.getItem('studio:2:autoSaveEnabled'), 'false');
    chooseConnection('direct');
    publishDownloadSettings({ ...DEFAULT_DOWNLOAD_SETTINGS, autoSaveEnabled: true });
    assert.equal(localStorage.getItem('autoSaveEnabled'), 'true');
    assert.equal(localStorage.getItem('studio:2:autoSaveEnabled'), 'false');
  } finally {
    delete globalThis.window;
  }
});

test('只用当前账号的本地自动下载偏好作为服务端缺省字段', () => {
  const cache = createScopedStorage(storage(), 'studio:8:');
  cache.setItem('autoSaveEnabled', 'true');
  assert.equal(resolveDownloadSettings({}, cache).autoSaveEnabled, true);
  assert.equal(resolveDownloadSettings({ autoSaveEnabled: false }, cache).autoSaveEnabled, false);
});

test('旧和新日期命名值均使用本地时间', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 10, 28, 10, 20, 30) });
  for (const namingMethod of ['datetime', 'localDateTime']) {
    assert.equal(generateFileName({ seed: 42 }, { namingMethod }), 'AI_Image_2026-11-28_10-20-30.png');
  }
});

test('同用户下载间隔 200 毫秒，处理 false 和异常，取消失活的任务', async () => {
  const scheduled = [], events = [];
  const queue = createAutoDownloadQueue({ delay: ms => new Promise(resolve => scheduled.push({ ms, resolve })) });
  let active = true;
  const enqueue = (owner, name, download) => queue(owner, {
    download: () => { events.push(name); return download(); },
    onFailure: () => events.push(name + '-failed'),
    isCurrent: () => active,
  });
  const first = enqueue('studio:1', 'first', () => false);
  const second = enqueue('studio:1', 'second', () => { throw Error('failed'); });
  const third = enqueue('studio:1', 'third', () => true);
  await first;
  await Promise.resolve();
  assert.deepEqual(events, ['first', 'first-failed']);
  assert.equal(scheduled[0].ms, 200);
  scheduled.shift().resolve();
  await second;
  await Promise.resolve();
  assert.deepEqual(events, ['first', 'first-failed', 'second', 'second-failed']);
  active = false;
  scheduled.shift().resolve();
  await third;
  await Promise.resolve();
  scheduled.shift().resolve();
  assert.equal(events.includes('third'), false);
});
