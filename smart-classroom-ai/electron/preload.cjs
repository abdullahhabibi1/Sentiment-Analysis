const { contextBridge, ipcRenderer } = require('electron');

// Log that preload is running
console.log('[PRELOAD] Preload script initializing');

// Wait for window load and check app logs
setTimeout(() => {
  if (window.appLogs && window.appLogs.length > 0) {
    window.appLogs.forEach(log => {
      console.log(`[APP LOG] ${log.msg}`);
    });
  } else {
    console.log('[PRELOAD] No app logs detected yet');
    if (window.__moduleDebug) {
      console.log('[PRELOAD] Module debug:', JSON.stringify(window.__moduleDebug));
    }
  }
}, 2000);

// Capture console logs and send to main process
try {
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;

  console.log = function(...args) {
    originalLog.apply(console, args);
    try {
      ipcRenderer.send('console-log', { level: 'info', message: args.map(a => {
        if (typeof a === 'object') return JSON.stringify(a);
        return String(a);
      }).join(' ') });
    } catch(e) {
      originalLog('IPC Send Error:', e.message);
    }
  };

  console.error = function(...args) {
    originalError.apply(console, args);
    try {
      ipcRenderer.send('console-log', { level: 'error', message: args.map(a => {
        if (typeof a === 'object') return JSON.stringify(a);
        return String(a);
      }).join(' ') });
    } catch(e) {
      originalError('IPC Send Error:', e.message);
    }
  };

  console.warn = function(...args) {
    originalWarn.apply(console, args);
    try {
      ipcRenderer.send('console-log', { level: 'warn', message: args.map(a => {
        if (typeof a === 'object') return JSON.stringify(a);
        return String(a);
      }).join(' ') });
    } catch(e) {
      originalWarn('IPC Send Error:', e.message);
    }
  };
  
  console.log('[PRELOAD] Console override installed');
} catch(e) {
  console.error('[PRELOAD] Error installing console override:', e);
}

contextBridge.exposeInMainWorld('electronAPI', {
  // Basic Info
  getAppVersion: () =>
    ipcRenderer.invoke('get-app-version'),
  getSystemInfo: () =>
    ipcRenderer.invoke('get-system-info'),
  getMemoryUsage: () =>
    ipcRenderer.invoke('get-memory-usage'),

  // File Operations
  savePdf: (content, filename) =>
    ipcRenderer.invoke('save-pdf', { content, filename }),
  saveCsv: (content, filename) =>
    ipcRenderer.invoke('save-csv', { content, filename }),
  saveJson: (data, filename) =>
    ipcRenderer.invoke('save-json', { data, filename }),
  readFile: (filepath) =>
    ipcRenderer.invoke('read-file', { filepath }),
  
  // File Dialogs
  saveFileDialog: (options) =>
    ipcRenderer.invoke('show-save-dialog', options),
  openFileDialog: (options) =>
    ipcRenderer.invoke('show-open-dialog', options),

  // Session/Data
  getAppPath: () =>
    ipcRenderer.invoke('get-app-path'),
  createSessionDir: (sessionName) =>
    ipcRenderer.invoke('create-session-dir', { sessionName }),

  // Legacy methods (keep for backwards compatibility)
  saveFile: (content, filename, format) =>
    ipcRenderer.invoke('save-file', { content, filename, format }),
  showSaveDialog: (options) =>
    ipcRenderer.invoke('show-save-dialog', options),
});
