/**
 * Electron Bridge Service
 * Provides easy access to Electron IPC APIs for React components
 */

class ElectronBridge {
  constructor() {
    this.api = window.electronAPI || null;
  }

  isAvailable() {
    return this.api !== null;
  }

  // ============================================
  // BASIC INFO
  // ============================================
  async getAppVersion() {
    if (!this.isAvailable()) return null;
    try {
      return await this.api.getAppVersion();
    } catch (error) {
      console.error('[ElectronBridge] getAppVersion error:', error);
      return null;
    }
  }

  async getSystemInfo() {
    if (!this.isAvailable()) return null;
    try {
      return await this.api.getSystemInfo();
    } catch (error) {
      console.error('[ElectronBridge] getSystemInfo error:', error);
      return null;
    }
  }

  async getMemoryUsage() {
    if (!this.isAvailable()) return null;
    try {
      return await this.api.getMemoryUsage();
    } catch (error) {
      console.error('[ElectronBridge] getMemoryUsage error:', error);
      return null;
    }
  }

  // ============================================
  // FILE OPERATIONS
  // ============================================
  async savePdf(pdfBase64, filename = null) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot save PDF.');
      return { success: false, error: 'Electron API not available' };
    }

    try {
      const finalFilename = filename || `report-${Date.now()}.pdf`;
      return await this.api.savePdf(pdfBase64, finalFilename);
    } catch (error) {
      console.error('[ElectronBridge] savePdf error:', error);
      return { success: false, error: error.message };
    }
  }

  async saveCsv(csvContent, filename = null) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot save CSV.');
      return { success: false, error: 'Electron API not available' };
    }

    try {
      const finalFilename = filename || `data-${Date.now()}.csv`;
      return await this.api.saveCsv(csvContent, finalFilename);
    } catch (error) {
      console.error('[ElectronBridge] saveCsv error:', error);
      return { success: false, error: error.message };
    }
  }

  async saveJson(jsonData, filename = null) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot save JSON.');
      return { success: false, error: 'Electron API not available' };
    }

    try {
      const finalFilename = filename || `data-${Date.now()}.json`;
      return await this.api.saveJson(jsonData, finalFilename);
    } catch (error) {
      console.error('[ElectronBridge] saveJson error:', error);
      return { success: false, error: error.message };
    }
  }

  async openFileDialog(options = {}) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot open file dialog.');
      return { cancelled: true, error: 'Electron API not available' };
    }

    try {
      return await this.api.openFileDialog(options);
    } catch (error) {
      console.error('[ElectronBridge] openFileDialog error:', error);
      return { cancelled: true, error: error.message };
    }
  }

  async saveFileDialog(options = {}) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot open save dialog.');
      return { cancelled: true, error: 'Electron API not available' };
    }

    try {
      return await this.api.saveFileDialog(options);
    } catch (error) {
      console.error('[ElectronBridge] saveFileDialog error:', error);
      return { cancelled: true, error: error.message };
    }
  }

  async readFile(filepath) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot read file.');
      return { success: false, error: 'Electron API not available' };
    }

    try {
      return await this.api.readFile(filepath);
    } catch (error) {
      console.error('[ElectronBridge] readFile error:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // SESSION/DATA
  // ============================================
  async getAppPath() {
    if (!this.isAvailable()) return null;
    try {
      return await this.api.getAppPath();
    } catch (error) {
      console.error('[ElectronBridge] getAppPath error:', error);
      return null;
    }
  }

  async createSessionDir(sessionName) {
    if (!this.isAvailable()) {
      console.warn('[ElectronBridge] Electron API not available. Cannot create session dir.');
      return { success: false, error: 'Electron API not available' };
    }

    try {
      return await this.api.createSessionDir(sessionName);
    } catch (error) {
      console.error('[ElectronBridge] createSessionDir error:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // EXPORT HELPERS
  // ============================================
  async exportSessionData(sessionData, format = 'json') {
    if (format === 'json') {
      return this.saveJson(sessionData, `session-${sessionData.id || Date.now()}.json`);
    } else if (format === 'csv') {
      const csv = this.jsonToCsv(sessionData);
      return this.saveCsv(csv, `session-${sessionData.id || Date.now()}.csv`);
    }
  }

  jsonToCsv(data) {
    if (Array.isArray(data)) {
      const headers = Object.keys(data[0]);
      const rows = data.map(obj =>
        headers.map(header => {
          const value = obj[header];
          // Escape quotes and wrap in quotes if contains comma
          const escaped = String(value).replace(/"/g, '""');
          return escaped.includes(',') ? `"${escaped}"` : escaped;
        }).join(',')
      );
      return [headers.join(','), ...rows].join('\n');
    }
    return '';
  }
}

export const electronBridge = new ElectronBridge();
