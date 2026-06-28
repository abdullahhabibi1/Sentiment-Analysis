/**
 * useFilePersistence Hook
 * Provides real-time file persistence with live UI feedback
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { FilePersistenceService } from '../services/FilePersistenceService.js';

export function useFilePersistence() {
  const persistenceRef = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [lastSave, setLastSave] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle, saving, saved, error
  const [eventCount, setEventCount] = useState(0);
  const [sessionPath, setSessionPath] = useState(null);

  // Initialize persistence service
  useEffect(() => {
    const init = async () => {
      try {
        persistenceRef.current = new FilePersistenceService();
        const result = await persistenceRef.current.init();
        
        setSessionId(persistenceRef.current.sessionId);
        setSessionPath(result.path);
        setIsInitialized(true);
        console.log('[useFilePersistence] Initialized:', persistenceRef.current.sessionId);

        // Listen for save events
        if (persistenceRef.current) {
          persistenceRef.current.onSave((data) => {
            setLastSave(data);
            setSaveStatus('saved');
            if (data.count) setEventCount(data.count);
            
            // Reset status after 2 seconds
            setTimeout(() => setSaveStatus('idle'), 2000);
          });
        }
      } catch (error) {
        console.error('[useFilePersistence] Init error:', error);
        setIsInitialized(true); // Still mark as initialized even if no Electron
      }
    };

    init();
  }, []);

  // Callback to save behavior events
  const saveBehaviorEvents = useCallback(async (events) => {
    if (persistenceRef.current && isInitialized) {
      setSaveStatus('saving');
      try {
        await persistenceRef.current.saveBehaviorEvents(events);
      } catch (error) {
        console.error('[useFilePersistence] Save error:', error);
        setSaveStatus('error');
      }
    }
  }, [isInitialized]);

  // Callback to save metrics
  const saveMetrics = useCallback(async (metrics) => {
    if (persistenceRef.current && isInitialized) {
      try {
        await persistenceRef.current.saveSessionMetrics(metrics);
      } catch (error) {
        console.error('[useFilePersistence] Metrics save error:', error);
      }
    }
  }, [isInitialized]);

  // Callback to save emotion history
  const saveEmotions = useCallback(async (emotions) => {
    if (persistenceRef.current && isInitialized) {
      try {
        await persistenceRef.current.saveEmotionHistory(emotions);
      } catch (error) {
        console.error('[useFilePersistence] Emotions save error:', error);
      }
    }
  }, [isInitialized]);

  // Callback to export final session
  const exportFinal = useCallback(async (sessionData) => {
    if (persistenceRef.current && isInitialized) {
      setSaveStatus('saving');
      try {
        const result = await persistenceRef.current.exportSessionFinal(sessionData);
        if (result.success) {
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
        return result;
      } catch (error) {
        console.error('[useFilePersistence] Export error:', error);
        setSaveStatus('error');
        return { success: false, error: error.message };
      }
    }
  }, [isInitialized]);

  // Callback to get stats
  const getStats = useCallback(() => {
    return persistenceRef.current?.getStats() || {};
  }, []);

  return {
    isInitialized,
    sessionId,
    sessionPath,
    lastSave,
    saveStatus,
    eventCount,
    saveBehaviorEvents,
    saveMetrics,
    saveEmotions,
    exportFinal,
    getStats,
  };
}
