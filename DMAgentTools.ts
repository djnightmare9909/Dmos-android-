import { WebPlugin, registerPlugin } from '@capacitor/core';

export interface DMAgentToolsPlugin {
  getCurrentLocation(): Promise<{ latitude: number; longitude: number; address?: string }>;
  getCurrentTime(): Promise<{ timestamp: string; timezone: string; localTime: string }>;
}

export class DMAgentToolsWeb extends WebPlugin implements DMAgentToolsPlugin {
  async getCurrentLocation(): Promise<{ latitude: number; longitude: number; address?: string }> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject('Geolocation not supported in this browser environment');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                resolve({
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude
                });
            },
            (err) => {
                console.warn('Geolocation failed', err);
                reject(err);
            },
            { enableHighAccuracy: true, timeout: 5000 }
        );
    });
  }

  async getCurrentTime(): Promise<{ timestamp: string; timezone: string; localTime: string }> {
    const now = new Date();
    return {
        timestamp: now.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        localTime: now.toLocaleString()
    };
  }
}

const DMAgentTools = registerPlugin<DMAgentToolsPlugin>('DMAgentTools', {
  web: () => new DMAgentToolsWeb(),
});

export default DMAgentTools;