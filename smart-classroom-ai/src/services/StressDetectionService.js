/**
 * Stress Detection Service
 * Detects prolonged stress (angry/fearful emotions) lasting 15+ seconds
 * 
 * Features:
 * - Tracks continuous stress duration
 * - Detects when stress threshold (angry > 0.5 or fearful > 0.5) is crossed
 * - Maintains stress session data
 * - Provides debug information
 */

export class StressDetectionService {
  constructor(config = {}) {
    this.stressThreshold = config.stressThreshold || 0.5;
    this.stressDurationThreshold = config.stressDurationThreshold || 15000; // 15 seconds
    
    this.currentStressSession = null;
    this.stressEvents = [];
    this.stressFrames = 0;
    this.lastStressFrameTime = 0;
    
    this.statistics = {
      totalStressDetections: 0,
      totalStressDuration: 0,
      averageStressDuration: 0,
      stressInterruptions: 0,
      maxConsecutiveStressDuration: 0,
    };
    
    this.debugLog = [];
    this.maxDebugLogSize = 100;
  }

  /**
   * Process frame for stress detection
   * @param {Object} emotions - Emotion scores { angry, fearful, ... }
   * @param {number} timestamp - Current timestamp
   * @returns {Object} Stress detection result
   */
  processFrame(emotions = {}, timestamp = Date.now()) {
    const angry = emotions.angry || 0;
    const fearful = emotions.fearful || 0;
    const maxStress = Math.max(angry, fearful);
    
    const isStressed = maxStress > this.stressThreshold;
    const now = timestamp;
    
    // Start stress session if not already started
    if (isStressed && !this.currentStressSession) {
      this.currentStressSession = {
        startTime: now,
        startEmotions: { angry, fearful },
        peakStress: maxStress,
        duration: 0,
        frameCount: 0,
      };
      this.lastStressFrameTime = now;
      this._addDebugLog('✓ Stress session started', { angry, fearful });
    }
    
    // Continue stress session if already started
    if (isStressed && this.currentStressSession) {
      const duration = now - this.currentStressSession.startTime;
      this.currentStressSession.duration = duration;
      this.currentStressSession.frameCount += 1;
      this.currentStressSession.peakStress = Math.max(
        this.currentStressSession.peakStress,
        maxStress
      );
      this.lastStressFrameTime = now;
      this.stressFrames += 1;
    }
    
    // End stress session if not stressed anymore
    if (!isStressed && this.currentStressSession) {
      const duration = this.currentStressSession.duration;
      
      // Check if stress was prolonged enough (15+ seconds)
      const stressDetected = duration >= this.stressDurationThreshold;
      
      if (stressDetected) {
        this._recordStressEvent(this.currentStressSession);
        this._addDebugLog('🔴 STRESS DETECTED (15+ seconds)', {
          duration: duration / 1000,
          peakStress: this.currentStressSession.peakStress,
        });
      } else {
        this._addDebugLog('⏸️ Stress ended (< 15 seconds)', {
          duration: duration / 1000,
        });
      }
      
      this.currentStressSession = null;
    }
    
    return {
      isCurrentlyStressed: isStressed,
      stressLevel: maxStress,
      stressDuration: this.currentStressSession ? 
        this.currentStressSession.duration : 0,
      stressDetected: isStressed && this.currentStressSession && 
        (now - this.currentStressSession.startTime) >= this.stressDurationThreshold,
      emotions: { angry, fearful },
      hasActiveSession: this.currentStressSession !== null,
      sessionInfo: this.currentStressSession,
    };
  }

  /**
   * Get debug information
   */
  getDebugInfo() {
    return {
      currentSession: this.currentStressSession,
      stressEvents: this.stressEvents,
      statistics: this.statistics,
      debugLog: this.debugLog,
      stressFrameCount: this.stressFrames,
    };
  }

  /**
   * Reset stress detection
   */
  reset() {
    this.currentStressSession = null;
    this.stressEvents = [];
    this.stressFrames = 0;
    this.statistics = {
      totalStressDetections: 0,
      totalStressDuration: 0,
      averageStressDuration: 0,
      stressInterruptions: 0,
      maxConsecutiveStressDuration: 0,
    };
    this.debugLog = [];
  }

  /**
   * Private: Record stress event
   */
  _recordStressEvent(session) {
    const event = {
      timestamp: Date.now(),
      startTime: session.startTime,
      duration: session.duration,
      peakStress: session.peakStress,
      frameCount: session.frameCount,
    };
    
    this.stressEvents.push(event);
    
    // Update statistics
    this.statistics.totalStressDetections += 1;
    this.statistics.totalStressDuration += session.duration;
    this.statistics.averageStressDuration = 
      this.statistics.totalStressDuration / this.statistics.totalStressDetections;
    this.statistics.maxConsecutiveStressDuration = Math.max(
      this.statistics.maxConsecutiveStressDuration,
      session.duration
    );
    
    // Keep only recent events
    if (this.stressEvents.length > 100) {
      this.stressEvents.shift();
    }
  }

  /**
   * Private: Add debug log entry
   */
  _addDebugLog(message, data = {}) {
    this.debugLog.push({
      timestamp: Date.now(),
      message,
      data,
    });
    
    // Keep only recent logs
    if (this.debugLog.length > this.maxDebugLogSize) {
      this.debugLog.shift();
    }
  }

  /**
   * Get statistics
   */
  getStatistics() {
    return {
      ...this.statistics,
      currentSessionDuration: this.currentStressSession ? 
        this.currentStressSession.duration : null,
    };
  }
}
