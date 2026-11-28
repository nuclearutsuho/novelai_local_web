const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export function createAutoDownloadQueue({ delay = wait, interval = 200 } = {}) {
  const tails = new Map();
  return (owner, { isCurrent, download, onFailure }) => {
    const previous = tails.get(owner);
    const result = (previous || Promise.resolve()).then(async () => {
      if (!isCurrent()) return;
      let started;
      try { started = await download(); } catch { started = false; }
      if (started === false && isCurrent()) onFailure();
    });
    // 末尾也留出冷却时间：最后一张刚触发时可能接着收到另一批结果。
    const tail = result.catch(() => {}).then(() => delay(interval));
    tails.set(owner, tail);
    void tail.then(() => { if (tails.get(owner) === tail) tails.delete(owner); });
    return result;
  };
}
