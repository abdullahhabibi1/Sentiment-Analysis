import { useEffect, useState, useCallback } from 'react';
import { electronBridge } from '../services/ElectronBridge.js';

/**
 * Main useElectron hook - provides access to all Electron APIs
 */
export const useElectron = () => {
  const [isElectron, setIsElectron] = useState(false);
  const [appVersion, setAppVersion] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initElectron = async () => {
      try {
        const available = electronBridge.isAvailable();
        setIsElectron(available);

        if (available) {
          const version = await electronBridge.getAppVersion();
          const info = await electronBridge.getSystemInfo();
          setAppVersion(version);
          setSystemInfo(info);
          console.log('[useElectron] Initialized:', { version, info });
        }
      } catch (error) {
        console.error('[useElectron] Initialization error:', error);
      } finally {
        setLoading(false);
      }
    };

    initElectron();
  }, []);

  return {
    isElectron,
    appVersion,
    systemInfo,
    loading,
    // File operations
    savePdf: useCallback((pdfBase64, filename) => 
      electronBridge.savePdf(pdfBase64, filename), []),
    saveCsv: useCallback((csvContent, filename) => 
      electronBridge.saveCsv(csvContent, filename), []),
    saveJson: useCallback((jsonData, filename) => 
      electronBridge.saveJson(jsonData, filename), []),
    openFileDialog: useCallback((options) => 
      electronBridge.openFileDialog(options), []),
    saveFileDialog: useCallback((options) => 
      electronBridge.saveFileDialog(options), []),
    readFile: useCallback((filepath) => 
      electronBridge.readFile(filepath), []),
    // Session/data
    getAppPath: useCallback(() => 
      electronBridge.getAppPath(), []),
    createSessionDir: useCallback((sessionName) => 
      electronBridge.createSessionDir(sessionName), []),
    exportSessionData: useCallback((data, format) => 
      electronBridge.exportSessionData(data, format), []),
  };
};

/**
 * Hook for accessing Electron app version
 */
export const useAppVersion = () => {
  const { appVersion, loading } = useElectron();
  return { version: appVersion || '0.0.1', loading };
};

/**
 * Hook for accessing system information
 */
export const useSystemInfo = () => {
  const { systemInfo, loading } = useElectron();
  return { systemInfo, loading };
};

/**
 * Hook for file operations
 */
export const useFileOperations = () => {
  return {
    savePdf: useCallback((pdfBase64, filename) => 
      electronBridge.savePdf(pdfBase64, filename), []),
    saveCsv: useCallback((csvContent, filename) => 
      electronBridge.saveCsv(csvContent, filename), []),
    saveJson: useCallback((jsonData, filename) => 
      electronBridge.saveJson(jsonData, filename), []),
    openFileDialog: useCallback((options) => 
      electronBridge.openFileDialog(options), []),
    saveFileDialog: useCallback((options) => 
      electronBridge.saveFileDialog(options), []),
    readFile: useCallback((filepath) => 
      electronBridge.readFile(filepath), []),
  };
};

/**
 * Hook for session/data operations
 */
export const useSessionData = () => {
  return {
    getAppPath: useCallback(() => 
      electronBridge.getAppPath(), []),
    createSessionDir: useCallback((sessionName) => 
      electronBridge.createSessionDir(sessionName), []),
    exportSessionData: useCallback((data, format) => 
      electronBridge.exportSessionData(data, format), []),
  };
};
