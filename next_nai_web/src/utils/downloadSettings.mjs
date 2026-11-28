import { currentStorageScope, userStorage } from './userStorage.mjs';

export const DEFAULT_DOWNLOAD_SETTINGS = Object.freeze({
  autoSaveEnabled: false, fileNamePrefix: 'AI_Image', namingMethod: 'seed',
});

export function resolveDownloadSettings(settings = {}, storage = userStorage) {
  const namingMethod = settings.namingMethod ?? storage.getItem('namingMethod') ?? 'seed';
  return {
    autoSaveEnabled: settings.autoSaveEnabled == null
      ? storage.getItem('autoSaveEnabled') === 'true'
      : settings.autoSaveEnabled === true || settings.autoSaveEnabled === 'true',
    fileNamePrefix: settings.fileNamePrefix ?? storage.getItem('fileNamePrefix') ?? DEFAULT_DOWNLOAD_SETTINGS.fileNamePrefix,
    namingMethod: namingMethod === 'localDateTime' ? 'datetime' : namingMethod,
  };
}

export function publishDownloadSettings(settings) {
  for (const [key, value] of Object.entries(settings)) userStorage.setItem(key, String(value));
  window.dispatchEvent(new CustomEvent('imageSettingsUpdate', { detail: settings }));
}

// 在进入绘画工作区前恢复当前账户的设置；迟到的响应不能写进下一账户。
export async function syncDownloadSettings(apiClient, isActive = () => true) {
  const scope = currentStorageScope();
  const settings = await apiClient.getLocalSettings();
  if (!isActive() || currentStorageScope() !== scope) return false;
  publishDownloadSettings(resolveDownloadSettings(settings));
  return true;
}
