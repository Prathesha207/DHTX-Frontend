export interface BackendSettings {
  ip: string;
  port: number;
  https: boolean;
}

export interface ServerProfile {
  name: string;
  ip: string;
  port: number;
}

class ConnectionManager {
  private static instance: ConnectionManager;
  private currentSettings: BackendSettings = {
    ip: '127.0.0.1',
    port: 8000,
    https: false,
  };

  private constructor() {
    this.loadSettings();
  }

  public static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  private async loadSettings() {
    if (typeof window !== 'undefined' && (window as any).electron) {
      try {
        const settings = await (window as any).electron.getSettings();
        if (settings && settings.ip) {
          this.currentSettings = settings;
        }
      } catch (e) {
        console.error('Failed to load settings from electron store', e);
      }
    }
  }

  /** Returns true when running inside the Electron shell. */
  private isElectron(): boolean {
    return typeof window !== 'undefined' && !!(window as any).electron;
  }

  public getSettings(): BackendSettings {
    return this.currentSettings;
  }

  public async saveSettings(settings: BackendSettings) {
    this.currentSettings = settings;
    if (typeof window !== 'undefined' && (window as any).electron) {
      await (window as any).electron.saveSettings(settings);
    }
  }

  /**
   * Returns the base URL for REST API calls.
   *
   * - Electron: direct URL to the configured backend (e.g. http://192.168.1.5:8000)
   * - Browser:  relative proxy path routed through the Next.js dev/standalone server
   *             (/api/backend → http://127.0.0.1:8000 via next.config.ts rewrites)
   *             This avoids all cross-origin (CORS) differences between environments.
   */
  public getApiBase(): string {
    // Browser REST requests use the Next.js proxy so multipart uploads stay same-origin.
    if (!this.isElectron()) {
      return '';
    }

    const protocol = this.currentSettings.https ? 'https' : 'http';
    return `${protocol}://${this.currentSettings.ip}:${this.currentSettings.port}`;
  }

  /**
   * Returns the base URL for WebSocket connections.
   *
   * - Electron: direct ws:// URL to the configured backend
   * - Browser:  Next.js rewrites do not support WebSocket upgrades, so we fall
   *             back to the direct backend URL (ws://127.0.0.1:8000).
   *             CORS does not apply to WebSocket connections, so this is safe.
   */
  public getWsBase(): string {
    const protocol = this.currentSettings.https ? 'wss' : 'ws';
    return `${protocol}://${this.currentSettings.ip}:${this.currentSettings.port}`;
  }

  public async checkHealth(): Promise<boolean> {
    try {
      const healthUrl = this.isElectron()
        ? `${this.getApiBase()}/`
        : '/api/health';
      const res = await fetch(healthUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(3000) as any
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  public async discoverServers(): Promise<ServerProfile[]> {
    if (typeof window !== 'undefined' && (window as any).electron) {
      return await (window as any).electron.discoverServers();
    }
    return [];
  }
}

export const connectionManager = ConnectionManager.getInstance();
