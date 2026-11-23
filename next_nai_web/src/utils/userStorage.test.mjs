import assert from 'node:assert/strict';
import test from 'node:test';
import { scopedDatabaseName } from './userStorage.mjs';
import { presetStorage } from '../components/ai-painting/ImageProcessing/compositor/lib/adjustment-presets.js';

test('图像处理预设数据库绑定读取发起时的身份，独立模式沿用无前缀数据库', async () => {
  let user = '17';
  let studio = true;
  const opens = [];
  globalThis.window = { sessionStorage: { getItem: key => key === 'idlecloud.connection' ? (studio ? 'studio' : 'direct') : user } };
  globalThis.indexedDB = { open(name) {
    opens.push(name);
    const request = {};
    queueMicrotask(() => { request.error = new Error('fixture'); request.onerror(); });
    return request;
  } };
  try {
    assert.equal(scopedDatabaseName('novelai-image-processing'), 'studio:17:novelai-image-processing');
    const earlier = presetStorage();
    user = '91';
    const later = presetStorage();
    studio = false;
    const independent = presetStorage();
    assert.deepEqual((await Promise.allSettled([earlier, later, independent])).map(row => row.status),
      ['rejected', 'rejected', 'rejected']);
    assert.deepEqual(opens, [
      'studio:17:novelai-image-processing-postprocessing',
      'studio:91:novelai-image-processing-postprocessing',
      'novelai-image-processing-postprocessing',
    ]);
  } finally {
    delete globalThis.window;
    delete globalThis.indexedDB;
  }
});
