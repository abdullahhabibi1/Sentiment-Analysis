/**
 * Electron Bridge - Provides safe access to Electron APIs
 * Handles both Electron and web environments
 */

export class ElectronBridge {
  constructor() {
    this.isElectron = this.detectElectron();
    this.api = this.isElectron ? window.electronAPI : null;
  }

  detectElectron() {
    try {
      return !!(window && window.electronAPI);
    } catch {
      return false;
    }
  }

  // App Info Methods
  async getAppVersion() {
    if (!this.isElectron) return '0.0.1-web';
    return await this.api.getAppVersion();
  }

  async getSystemInfo() {
    if (!this.isElectron) {
      return {
        platform: navigator.platform,
        arch: 'unknown',
        cpus: navigator.hardwareConcurrency || 4,
        totalMemory: 0,
        freeMemory: 0,
      };
    }
    return await this.api.getSystemInfo();
  }

  async getMemoryUsage() {
    if (!this.isElectron) {
      if (performance.memory) {
        return {
          heapUsed: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
          heapTotal: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
          external: 0,
          rss: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024),
        };
      }
      return {
        heapUsed: 0,
        heapTotal: 0,
        external: 0,
        rss: 0,
      };
    }
    return await this.api.getMemoryUsage();
  }

  // Clipboard Methods
  async copyToClipboard(text) {
    if (!this.isElectron) {
      try {
        await navigator.clipboard.writeText(text);
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
    return await this.api.copyToClipboard(text);
  }

  // Window Control Methods
  minimizeWindow() {
    if (this.isElectron && this.api) {
      this.api.minimizeWindow();
    }
  }

  maximizeWindow() {
    if (this.isElectron && this.api) {
      this.api.maximizeWindow();
    }
  }

  closeWindow() {
    if (this.isElectron && this.api) {
      this.api.closeWindow();
    }
  }

  // Memory Management
  forceGC() {
    if (this.isElectron && this.api) {
      this.api.forceGC();
    }
  }

  // Event Listeners
  onMemoryWarning(callback) {
    if (this.isElectron && this.api) {
      this.api.onMemoryWarning(callback);
    }
  }

  onMemoryCritical(callback) {
    if (this.isElectron && this.api) {
      this.api.onMemoryCritical(callback);
    }
  }

  // Cleanup
  removeMemoryWarningListener() {
    if (this.isElectron && this.api) {
      this.api.removeMemoryWarningListener();
    }
  }

  removeMemoryCriticalListener() {
    if (this.isElectron && this.api) {
      this.api.removeMemoryCriticalListener();
    }
  }

  removeAllListeners() {
    if (this.isElectron && this.api) {
      this.api.removeAllListeners();
    }
  }
}

export const electronBridge = new ElectronBridge();

export default electronBridge;
