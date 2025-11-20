import { WebPlugin, registerPlugin } from '@capacitor/core';

export interface DMSecureStoragePlugin {
  saveApiKey(options: { key: string }): Promise<void>;
  loadApiKey(): Promise<{ value: string | null }>;
  clearApiKey(): Promise<void>;
}

export class DMSecureStorageWeb extends WebPlugin implements DMSecureStoragePlugin {
  async saveApiKey(options: { key: string }): Promise<void> {
    localStorage.setItem('dm_os_api_key', options.key);
  }
  async loadApiKey(): Promise<{ value: string | null }> {
    return { value: localStorage.getItem('dm_os_api_key') };
  }
  async clearApiKey(): Promise<void> {
    localStorage.removeItem('dm_os_api_key');
  }
}

const DMSecureStorage = registerPlugin<DMSecureStoragePlugin>('DMSecureStorage', {
  web: () => new DMSecureStorageWeb(),
});

export default DMSecureStorage;