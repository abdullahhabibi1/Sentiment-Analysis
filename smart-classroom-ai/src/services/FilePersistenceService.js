/**
 * File Persistence Service - Real-time saving to local files
 * Saves behavior events, session data, and analytics to disk
 */

import { electronBridge } from './ElectronBridge.js';

export class FilePersistenceService {
  constructor() {
    this.sessionId = this.generateSessionId();
    this.sessionPath = null;
    this.eventBuffer = [];
    this.maxBufferSize = 100;
    this.saveCallbacks = [];
    this.isInitialized = false;
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Initialize the persistence service and create session directory
   */
  async init() {
    try {
      if (electronBridge.isAvailable()) {
        const result = await electronBridge.createSessionDir(this.sessionId);
        if (result.success) {
          this.sessionPath = result.path;
          console.log('[FilePersistence] Session path:', this.sessionPath);
          
          // Create initial session metadata file
          await this.saveSessionMetadata();
          this.isInitialized = true;
          return { success: true, path: this.sessionPath };
        }
      } else {
        console.warn('[FilePersistence] Electron not available, using fallback mode');
        this.isInitialized = true;
        return { success: false, message: 'Electron API not available' };
      }
    } catch (error) {
      console.error('[FilePersistence] Init error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Register callback for save events
   */
  onSave(callback) {
    this.saveCallbacks.push(callback);
  }

  /**
   * Notify all registered callbacks of a save
   */
  notifySave(data) {
    this.saveCallbacks.forEach(cb => {
      try {
        cb(data);
      } catch (error) {
        console.error('[FilePersistence] Callback error:', error);
      }
    });
  }

  /**
   * Save behavior events in real-time
   */
  async saveBehaviorEvents(events) {
    if (!Array.isArray(events) || events.length === 0) return;

    try {
      this.eventBuffer = [...this.eventBuffer, ...events];

      // Auto-flush if buffer is full
      if (this.eventBuffer.length >= this.maxBufferSize) {
        await this.flushEvents();
      }

      // Notify listeners
      this.notifySave({
        type: 'events',
        count: this.eventBuffer.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[FilePersistence] Save events error:', error);
    }
  }

  /**
   * Flush buffered events to disk
   */
  async flushEvents() {
    if (this.eventBuffer.length === 0) return;

    try {
      const filename = `events_${Date.now()}.json`;
      const data = {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        eventCount: this.eventBuffer.length,
        events: this.eventBuffer,
      };

      if (electronBridge.isAvailable()) {
        const result = await electronBridge.saveJson(data, filename);
        if (result.success) {
          console.log('[FilePersistence] Events flushed:', this.eventBuffer.length);
          this.notifySave({
            type: 'events_flushed',
            count: this.eventBuffer.length,
            timestamp: new Date().toISOString(),
            filename,
          });
          this.eventBuffer = [];
        }
      }
    } catch (error) {
      console.error('[FilePersistence] Flush events error:', error);
    }
  }

  /**
   * Save session metrics in real-time
   */
  async saveSessionMetrics(metrics) {
    try {
      const data = {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        metrics,
      };

      if (electronBridge.isAvailable()) {
        const filename = `metrics_${this.sessionId}.json`;
        const result = await electronBridge.saveJson(data, filename);
        
        if (result.success) {
          this.notifySave({
            type: 'metrics',
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.error('[FilePersistence] Save metrics error:', error);
    }
  }

  /**
   * Save emotion history
   */
  async saveEmotionHistory(emotionData) {
    try {
      const data = {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        emotions: emotionData,
      };

      if (electronBridge.isAvailable()) {
        const filename = `emotions_${this.sessionId}.json`;
        const result = await electronBridge.saveJson(data, filename);
        
        if (result.success) {
          this.notifySave({
            type: 'emotions',
            count: emotionData.length,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.error('[FilePersistence] Save emotions error:', error);
    }
  }

  /**
   * Save complete session data
   */
  async saveSessionData(sessionData) {
    try {
      const data = {
        sessionId: this.sessionId,
        exportedAt: new Date().toISOString(),
        ...sessionData,
      };

      if (electronBridge.isAvailable()) {
        const filename = `session_${this.sessionId}_complete.json`;
        const result = await electronBridge.saveJson(data, filename);
        
        if (result.success) {
          console.log('[FilePersistence] Session saved:', filename);
          this.notifySave({
            type: 'session_saved',
            timestamp: new Date().toISOString(),
            filename,
          });
          return result;
        }
      }
    } catch (error) {
      console.error('[FilePersistence] Save session error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Save session metadata
   */
  async saveSessionMetadata() {
    try {
      const data = {
        sessionId: this.sessionId,
        createdAt: new Date().toISOString(),
        platform: navigator.platform,
        userAgent: navigator.userAgent,
      };

      if (electronBridge.isAvailable()) {
        const filename = `session_${this.sessionId}_metadata.json`;
        await electronBridge.saveJson(data, filename);
      }
    } catch (error) {
      console.error('[FilePersistence] Save metadata error:', error);
    }
  }

  /**
   * Get session statistics
   */
  getStats() {
    return {
      sessionId: this.sessionId,
      sessionPath: this.sessionPath,
      bufferSize: this.eventBuffer.length,
      isInitialized: this.isInitialized,
    };
  }

  /**
   * Export all data at session end
   */
  async exportSessionFinal(sessionData) {
    try {
      // Flush remaining events
      if (this.eventBuffer.length > 0) {
        await this.flushEvents();
      }

      // Save complete session
      const result = await this.saveSessionData(sessionData);
      
      if (result?.success) {
        console.log('[FilePersistence] Session export complete');
        this.notifySave({
          type: 'session_export_complete',
          timestamp: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      console.error('[FilePersistence] Final export error:', error);
      return { success: false, error: error.message };
    }
  }
}
