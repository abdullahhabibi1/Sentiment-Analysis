/**
 * Session Tracker Service
 * Tracks session metadata JSON file during monitoring
 * Prevents duplicate downloads and manages report generation
 */

export class SessionTracker {
  constructor() {
    this.isMonitoring = false;
    this.currentSessionId = null;
    this.currentSessionData = null;
    this.sessionMetadata = null;
    this.sessionStartTime = null;
  }

  /**
   * Start monitoring session
   */
  startSession() {
    this.isMonitoring = true;
    this.currentSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.sessionStartTime = Date.now();
    this.currentSessionData = {
      sessionId: this.currentSessionId,
      startTime: new Date().toISOString(),
      duration: 0,
      metrics: {},
    };
    console.log('[SessionTracker] Session started:', this.currentSessionId);
    return this.currentSessionId;
  }

  /**
   * End monitoring session
   */
  endSession() {
    this.isMonitoring = false;
    const endTime = Date.now();
    const duration = (endTime - this.sessionStartTime) / 1000; // Convert to seconds
    this.currentSessionData.endTime = new Date().toISOString();
    this.currentSessionData.duration = duration;
    console.log('[SessionTracker] Session ended:', this.currentSessionId, `Duration: ${duration}s`);
    return this.currentSessionData;
  }

  /**
   * Check if currently monitoring
   */
  isSessionActive() {
    return this.isMonitoring;
  }

  /**
   * Update session data with metrics
   */
  updateSessionData(metrics) {
    if (this.isMonitoring && this.currentSessionData) {
      this.currentSessionData.metrics = {
        ...this.currentSessionData.metrics,
        ...metrics,
      };
      this.sessionMetadata = { ...this.currentSessionData };
    }
  }

  /**
   * Get current session metadata
   */
  getSessionMetadata() {
    return this.sessionMetadata || this.currentSessionData;
  }

  /**
   * Convert metrics to report format
   */
  getReportMetrics() {
    if (!this.currentSessionData?.metrics) return [];

    const metrics = this.currentSessionData.metrics;
    return [
      { label: 'Focus Events', value: metrics.focusCount || 0, status: (metrics.focusCount || 0) > 100 ? 'OK' : 'WARN' },
      { label: 'Sleep Events', value: metrics.sleepCount || 0, status: (metrics.sleepCount || 0) > 2 ? 'WARN' : 'OK' },
      { label: 'Multiple Persons Detected', value: metrics.multiplePersonCount || 0, status: (metrics.multiplePersonCount || 0) > 0 ? 'WARN' : 'OK' },
      { label: 'Stress Detected', value: metrics.stressCount || 0, status: (metrics.stressCount || 0) > 0 ? 'WARN' : 'OK' },
      { label: 'Confusion Detected', value: metrics.confusionCount || 0, status: (metrics.confusionCount || 0) > 0 ? 'WARN' : 'OK' },
      { label: 'Frustration Detected', value: metrics.frustrationCount || 0, status: (metrics.frustrationCount || 0) > 0 ? 'WARN' : 'OK' },
    ];
  }

  /**
   * Convert session data to PDF report format
   */
  getReportData() {
    if (!this.currentSessionData) return null;

    const metrics = this.currentSessionData.metrics || {};
    return {
      sessionDuration: this.formatDuration(this.currentSessionData.duration),
      sessionDate: new Date(this.currentSessionData.startTime),
      engagementScore: metrics.engagementScore || 100.0,
      duration: this.formatDuration(this.currentSessionData.duration),
      date: new Date(this.currentSessionData.startTime),
    };
  }

  /**
   * Format duration as "12m 58s"
   */
  formatDuration(seconds) {
    if (!seconds) return '0m 0s';
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${secs}s`;
  }

  /**
   * Clear session data
   */
  clearSession() {
    this.currentSessionId = null;
    this.currentSessionData = null;
    this.sessionMetadata = null;
    this.sessionStartTime = null;
    console.log('[SessionTracker] Session cleared');
  }

  /**
   * Check if should allow JSON download
   * Returns false if monitoring is active (suppress download)
   */
  shouldAllowJsonDownload() {
    return !this.isMonitoring;
  }

  /**
   * Get warning message if download is blocked
   */
  getBlockedDownloadMessage() {
    return '📊 Monitoring in progress. JSON download will be disabled. PDF report will be generated when monitoring stops.';
  }
}

export default SessionTracker;
