/**
 * Behavior Event Logger - Centralized Event Logging System
 * Logs focus, sleep, stress, confusion, and multiple person events
 */

export class BehaviorEventLogger {
  constructor(sessionId = null) {
    this.sessionId = sessionId || this.generateSessionId();
    this.events = [];
    this.maxEventsInMemory = 500;
    this.eventBuffer = [];
    this.bufferFlushThreshold = 50;

    // Event tracking
    this.lastEventTime = {};
    this.eventDuplicateThreshold = 1000; // 1 second

    // Counters for session metrics
    this.sessionMetrics = {
      focusLostCount: 0,
      sleepDetectedCount: 0,
      stressSpikCount: 0,
      confusionSpikeCount: 0,
      multiplePersonCount: 0,
      totalEvents: 0,
    };

    // Session timing
    this.sessionStartTime = Date.now();
    this.sessionEndTime = null;

    // Confidence tracking
    this.averageConfidence = 100;
    this.confidenceHistory = [];
    this.maxConfidenceHistory = 100;
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log focus lost event
   */
  logFocusLost(focusScore, confidence = 1.0, gazeTracking = {}) {
    const event = {
      type: 'FOCUS_LOST',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: {
        focusScore: Math.round(focusScore),
        confidence: Number(confidence.toFixed(2)),
        gazeDirection: gazeTracking.direction || 'unknown',
        gazeOnScreen: gazeTracking.onScreen || false,
      },
      duration: 0,
      severity: this.calculateSeverity(focusScore, 0),
    };

    return this.addEvent(event, 'FOCUS_LOST');
  }

  /**
   * Log sleep detected event
   */
  logSleepDetected(sleepScore, earData = {}, confidence = 1.0) {
    const event = {
      type: 'SLEEP_DETECTED',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: {
        sleepScore: Math.round(sleepScore),
        ear: Number((earData.smoothedEAR || 0).toFixed(4)),
        confidence: Number(confidence.toFixed(2)),
      },
      duration: 0,
      severity: this.calculateSeverity(0, sleepScore),
    };

    return this.addEvent(event, 'SLEEP_DETECTED');
  }

  /**
   * Log stress spike event
   */
  logStressSpike(stressScore, expressions = {}, confidence = 1.0) {
    const event = {
      type: 'STRESS_SPIKE',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: {
        stressScore: Math.round(stressScore),
        anger: Number((expressions.angry || 0).toFixed(2)),
        fear: Number((expressions.fearful || 0).toFixed(2)),
        sad: Number((expressions.sad || 0).toFixed(2)),
        confidence: Number(confidence.toFixed(2)),
      },
      duration: 0,
      severity: this.calculateSeverity(0, 0, stressScore),
    };

    return this.addEvent(event, 'STRESS_SPIKE');
  }

  /**
   * Log confusion spike event
   */
  logConfusionSpike(confusionScore, expressions = {}, headPose = {}, confidence = 1.0) {
    const event = {
      type: 'CONFUSION_SPIKE',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: {
        confusionScore: Math.round(confusionScore),
        surprise: Number((expressions.surprised || 0).toFixed(2)),
        neutral: Number((expressions.neutral || 0).toFixed(2)),
        headDirection: headPose.direction || 'unknown',
        confidence: Number(confidence.toFixed(2)),
      },
      duration: 0,
      severity: this.calculateSeverity(0, 0, 0, confusionScore),
    };

    return this.addEvent(event, 'CONFUSION_SPIKE');
  }

  /**
   * Log multiple persons detected
   */
  logMultiplePersons(personCount, confidence = 1.0) {
    const event = {
      type: 'MULTIPLE_PERSONS',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: {
        personCount: Math.round(personCount),
        confidence: Number(confidence.toFixed(2)),
      },
      duration: 0,
      severity: 'warning',
    };

    return this.addEvent(event, 'MULTIPLE_PERSONS');
  }

  /**
   * Log custom behavior event
   */
  logCustomEvent(eventType, eventData = {}, severity = 'info') {
    const event = {
      type: eventType,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      data: eventData,
      duration: 0,
      severity,
    };

    return this.addEvent(event, eventType);
  }

  /**
   * Add event with deduplication
   */
  addEvent(event, eventType) {
    const now = Date.now();
    const lastEventTime = this.lastEventTime[eventType] || 0;

    if (now - lastEventTime < this.eventDuplicateThreshold) {
      return false;
    }

    this.lastEventTime[eventType] = now;

    this.events.push(event);
    this.eventBuffer.push(event);

    if (this.events.length > this.maxEventsInMemory) {
      this.events.shift();
    }

    this.sessionMetrics.totalEvents++;
    this.updateMetricsCounter(eventType);
    this.updateConfidenceHistory(event.data.confidence || 1.0);

    if (this.eventBuffer.length >= this.bufferFlushThreshold) {
      this.flushBuffer();
    }

    return true;
  }

  /**
   * Update session metrics
   */
  updateMetricsCounter(eventType) {
    switch (eventType) {
      case 'FOCUS_LOST':
        this.sessionMetrics.focusLostCount++;
        break;
      case 'SLEEP_DETECTED':
        this.sessionMetrics.sleepDetectedCount++;
        break;
      case 'STRESS_SPIKE':
        this.sessionMetrics.stressSpikCount++;
        break;
      case 'CONFUSION_SPIKE':
        this.sessionMetrics.confusionSpikeCount++;
        break;
      case 'MULTIPLE_PERSONS':
        this.sessionMetrics.multiplePersonCount++;
        break;
    }
  }

  /**
   * Update confidence history
   */
  updateConfidenceHistory(confidence) {
    this.confidenceHistory.push(confidence);
    if (this.confidenceHistory.length > this.maxConfidenceHistory) {
      this.confidenceHistory.shift();
    }

    this.averageConfidence =
      this.confidenceHistory.reduce((a, b) => a + b, 0) / this.confidenceHistory.length;
  }

  /**
   * Calculate event severity
   */
  calculateSeverity(focusScore = 0, sleepScore = 0, stressScore = 0, confusionScore = 0) {
    if (sleepScore > 75 || focusScore < 20) return 'critical';
    if (stressScore > 70 || confusionScore > 65) return 'high';
    if (sleepScore > 50 || focusScore < 40) return 'warning';
    return 'info';
  }

  /**
   * Get all events for session
   */
  getSessionEvents(filter = {}) {
    let filtered = [...this.events];

    if (filter.type) {
      filtered = filtered.filter(e => e.type === filter.type);
    }

    if (filter.severity) {
      filtered = filtered.filter(e => e.severity === filter.severity);
    }

    if (filter.startTime && filter.endTime) {
      filtered = filtered.filter(
        e => e.timestamp >= filter.startTime && e.timestamp <= filter.endTime
      );
    }

    if (filter.limit) {
      filtered = filtered.slice(-filter.limit);
    }

    return filtered;
  }

  /**
   * Get events by type
   */
  getEventsByType(eventType) {
    return this.events.filter(e => e.type === eventType);
  }

  /**
   * Get events by severity
   */
  getEventsBySeverity(severity) {
    return this.events.filter(e => e.severity === severity);
  }

  /**
   * Get session summary
   */
  getSessionSummary() {
    const sessionDuration = (Date.now() - this.sessionStartTime) / 1000;

    return {
      sessionId: this.sessionId,
      duration: Math.round(sessionDuration),
      startTime: this.sessionStartTime,
      endTime: this.sessionEndTime,
      totalEvents: this.sessionMetrics.totalEvents,
      metrics: {
        focusLostCount: this.sessionMetrics.focusLostCount,
        sleepDetectedCount: this.sessionMetrics.sleepDetectedCount,
        stressSpikCount: this.sessionMetrics.stressSpikCount,
        confusionSpikeCount: this.sessionMetrics.confusionSpikeCount,
        multiplePersonCount: this.sessionMetrics.multiplePersonCount,
      },
      averageConfidence: Number(this.averageConfidence.toFixed(2)),
      eventCounts: {
        critical: this.events.filter(e => e.severity === 'critical').length,
        high: this.events.filter(e => e.severity === 'high').length,
        warning: this.events.filter(e => e.severity === 'warning').length,
        info: this.events.filter(e => e.severity === 'info').length,
      },
    };
  }

  /**
   * Get time-based event statistics
   */
  getEventTimeline() {
    const timeline = {};

    this.events.forEach(event => {
      const time = Math.floor(event.timestamp / 60000); // Group by minute
      if (!timeline[time]) {
        timeline[time] = {};
      }
      timeline[time][event.type] = (timeline[time][event.type] || 0) + 1;
    });

    return timeline;
  }

  /**
   * Flush buffer to persistent storage
   */
  flushBuffer() {
    if (this.eventBuffer.length === 0) return;

    const bufferCopy = [...this.eventBuffer];
    this.eventBuffer = [];

    return bufferCopy;
  }

  /**
   * Export session data
   */
  exportSession() {
    this.flushBuffer();

    return {
      sessionId: this.sessionId,
      startTime: this.sessionStartTime,
      endTime: this.sessionEndTime || Date.now(),
      duration: (this.sessionEndTime || Date.now()) - this.sessionStartTime,
      summary: this.getSessionSummary(),
      events: this.events,
      timeline: this.getEventTimeline(),
      metrics: this.sessionMetrics,
      averageConfidence: this.averageConfidence,
    };
  }

  /**
   * Export as JSON
   */
  exportAsJSON() {
    return JSON.stringify(this.exportSession(), null, 2);
  }

  /**
   * Export as CSV
   */
  exportAsCSV() {
    const headers = ['Timestamp', 'Type', 'Severity', 'Confidence', 'Data'];
    const rows = this.events.map(event => [
      new Date(event.timestamp).toISOString(),
      event.type,
      event.severity,
      event.data.confidence || 1.0,
      JSON.stringify(event.data),
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  /**
   * Clear session
   */
  clearSession() {
    this.events = [];
    this.eventBuffer = [];
    this.lastEventTime = {};
    this.sessionMetrics = {
      focusLostCount: 0,
      sleepDetectedCount: 0,
      stressSpikCount: 0,
      confusionSpikeCount: 0,
      multiplePersonCount: 0,
      totalEvents: 0,
    };
    this.confidenceHistory = [];
    this.averageConfidence = 100;
    this.sessionStartTime = Date.now();
    this.sessionEndTime = null;
  }

  /**
   * End session
   */
  endSession() {
    this.sessionEndTime = Date.now();
    this.flushBuffer();
    return this.getSessionSummary();
  }

  /**
   * Get recent events
   */
  getRecentEvents(limit = 20) {
    return this.events.slice(-limit);
  }

  /**
   * Get event statistics
   */
  getEventStatistics() {
    const stats = {
      totalEvents: this.events.length,
      eventTypes: {},
      severityDistribution: {
        critical: 0,
        high: 0,
        warning: 0,
        info: 0,
      },
      averageConfidence: this.averageConfidence,
    };

    this.events.forEach(event => {
      stats.eventTypes[event.type] = (stats.eventTypes[event.type] || 0) + 1;
      stats.severityDistribution[event.severity]++;
    });

    return stats;
  }

  /**
   * Get events in time range
   */
  getEventsInTimeRange(startTime, endTime) {
    return this.events.filter(e => e.timestamp >= startTime && e.timestamp <= endTime);
  }
}
