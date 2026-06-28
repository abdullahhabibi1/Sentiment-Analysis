/**
 * Optimized AI Engine for Sentiment & Behavior Analysis
 * 
 * Features:
 * - Rolling average smoothing (20-frame buffer)
 * - Weighted averaging based on confidence
 * - Alert debounce protection
 * - Low-confidence detection filtering
 * - Optimized for 720p webcam
 * - Reduced CPU usage
 */

export class AIEngine {
  constructor() {
    this.sessionMetrics = {
      focusScore: 50,
      stressScore: 0,
      confusionScore: 0,
      engagementScore: 80,
      sleepScore: 0,
      timestamp: Date.now(),
    };

    this.smoothingFactors = {
      focus: 0.85,
      stress: 0.80,
      confusion: 0.85,
      engagement: 0.80,
      sleep: 0.90,
    };

    this.confidenceThreshold = 0.6;
    this.rollingBufferSize = 20;

    this.rollingBuffers = {
      focus: [],
      stress: [],
      confusion: [],
      engagement: [],
      sleep: [],
      confidence: [],
    };

    this.eventLog = [];
    this.maxEventLogSize = 1000;

    this.alertDebounce = {
      HIGH_STRESS_DETECTED: 0,
      DROWSINESS_ALERT: 0,
      CONFUSION_DETECTED: 0,
      FOCUS_LOST: 0,
    };
    this.debounceInterval = 2000;
    this.debounceThreshold = 30;

    this.frameCount = 0;
    this.stressFrames = 0;
    this.confusionFrames = 0;
    this.focusedFrames = 0;
    this.drowsyFrames = 0;

    this.scoreHistory = {
      focus: [50],
      stress: [0],
      confusion: [0],
      engagement: [80],
      sleep: [0],
    };
    this.maxHistorySize = 300;

    this.sessionStartTime = Date.now();
    this.sessionDuration = 0;
  }

  initialize(config = {}) {
    if (config.smoothingFactors) {
      this.smoothingFactors = { ...this.smoothingFactors, ...config.smoothingFactors };
    }
    if (config.confidenceThreshold !== undefined) {
      this.confidenceThreshold = config.confidenceThreshold;
    }
    if (config.rollingBufferSize !== undefined) {
      this.rollingBufferSize = config.rollingBufferSize;
    }

    this.logEvent('ENGINE_INITIALIZED', {
      smoothingFactors: this.smoothingFactors,
      confidenceThreshold: this.confidenceThreshold,
      rollingBufferSize: this.rollingBufferSize,
      timestamp: Date.now(),
    });

    return {
      status: 'initialized',
      config: this.smoothingFactors,
    };
  }

  processFrame(detectionData) {
    this.frameCount++;

    const {
      expressions = {},
      eyeAspectRatio = 0.3,
      headPose = {},
      gazeTracking = {},
      faceDetection = {},
      isFaceDetected = false,
    } = detectionData;

    if (!isFaceDetected) {
      this.logEvent('NO_FACE_DETECTED', { frame: this.frameCount });
      return this.getMetrics();
    }

    const confidence = faceDetection.score || 0.9;
    if (confidence < this.confidenceThreshold) {
      return this.getMetrics();
    }

    const focusScore = this.calculateFocus(gazeTracking, headPose);
    const stressScore = this.calculateStress(expressions, headPose, eyeAspectRatio);
    const confusionScore = this.calculateConfusion(expressions, gazeTracking);
    const sleepScore = this.calculateSleep(eyeAspectRatio);
    const engagementScore = this.calculateEngagement(focusScore, stressScore, sleepScore);

    this.updateRollingBuffers(focusScore, stressScore, confusionScore, engagementScore, sleepScore, confidence);

    const smoothedFocus = this.getWeightedAverage('focus');
    const smoothedStress = this.getWeightedAverage('stress');
    const smoothedConfusion = this.getWeightedAverage('confusion');
    const smoothedEngagement = this.getWeightedAverage('engagement');
    const smoothedSleep = this.getWeightedAverage('sleep');

    this.sessionMetrics.focusScore =
      this.sessionMetrics.focusScore * this.smoothingFactors.focus +
      smoothedFocus * (1 - this.smoothingFactors.focus);

    this.sessionMetrics.stressScore =
      this.sessionMetrics.stressScore * this.smoothingFactors.stress +
      smoothedStress * (1 - this.smoothingFactors.stress);

    this.sessionMetrics.confusionScore =
      this.sessionMetrics.confusionScore * this.smoothingFactors.confusion +
      smoothedConfusion * (1 - this.smoothingFactors.confusion);

    this.sessionMetrics.engagementScore =
      this.sessionMetrics.engagementScore * this.smoothingFactors.engagement +
      smoothedEngagement * (1 - this.smoothingFactors.engagement);

    this.sessionMetrics.sleepScore =
      this.sessionMetrics.sleepScore * this.smoothingFactors.sleep +
      smoothedSleep * (1 - this.smoothingFactors.sleep);

    this.sessionMetrics.timestamp = Date.now();

    if (stressScore > 50) this.stressFrames++;
    if (confusionScore > 50) this.confusionFrames++;
    if (focusScore > 70) this.focusedFrames++;
    if (sleepScore > 60) this.drowsyFrames++;

    this.recordHistory();
    this.detectAnomaliesDebounced(
      Math.round(this.sessionMetrics.focusScore),
      Math.round(this.sessionMetrics.stressScore),
      Math.round(this.sessionMetrics.confusionScore),
      Math.round(this.sessionMetrics.sleepScore)
    );

    return this.getMetrics();
  }

  updateRollingBuffers(focus, stress, confusion, engagement, sleep, confidence) {
    this.rollingBuffers.focus.push(focus);
    this.rollingBuffers.stress.push(stress);
    this.rollingBuffers.confusion.push(confusion);
    this.rollingBuffers.engagement.push(engagement);
    this.rollingBuffers.sleep.push(sleep);
    this.rollingBuffers.confidence.push(confidence);

    if (this.rollingBuffers.focus.length > this.rollingBufferSize) {
      this.rollingBuffers.focus.shift();
      this.rollingBuffers.stress.shift();
      this.rollingBuffers.confusion.shift();
      this.rollingBuffers.engagement.shift();
      this.rollingBuffers.sleep.shift();
      this.rollingBuffers.confidence.shift();
    }
  }

  getWeightedAverage(metric) {
    const buffer = this.rollingBuffers[metric];
    const confidenceBuffer = this.rollingBuffers.confidence;

    if (buffer.length === 0) return 50;

    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = 0; i < buffer.length; i++) {
      const weight = confidenceBuffer[i];
      weightedSum += buffer[i] * weight;
      totalWeight += weight;
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  }

  calculateFocus(gazeTracking = {}, headPose = {}) {
    let score = 50;

    if (gazeTracking.onScreen) {
      score += 30;
    } else if (gazeTracking.direction === 'Center') {
      score += 20;
    } else {
      score -= 15;
    }

    if (headPose.direction === 'Center') {
      score += 25;
    } else if (headPose.neckMovement === 'Significant') {
      score -= 10;
    }

    if (headPose.horizontalAngle !== undefined && headPose.verticalAngle !== undefined) {
      const absH = Math.abs(headPose.horizontalAngle);
      const absV = Math.abs(headPose.verticalAngle);

      if (absH < 15 && absV < 15) {
        score += 15;
      } else if (absH > 35 || absV > 35) {
        score -= 15;
      }
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  calculateStress(expressions = {}, headPose = {}, eyeAspectRatio = 0.3) {
    let score = 0;

    const anger = expressions.angry || 0;
    const fear = expressions.fearful || 0;
    const sad = expressions.sad || 0;

    score += anger * 40 + fear * 35 + sad * 15;

    if (headPose.neckMovement === 'Significant') {
      score += 20;
    }

    if (eyeAspectRatio < 0.15) {
      score += 25;
    } else if (eyeAspectRatio < 0.20) {
      score += 15;
    }

    if (headPose.horizontalAngle !== undefined) {
      const absAngle = Math.abs(headPose.horizontalAngle);
      if (absAngle > 30) {
        score += 10;
      }
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  calculateConfusion(expressions = {}, gazeTracking = {}) {
    let score = 0;

    const surprise = expressions.surprised || 0;
    score += surprise * 60;

    const neutral = expressions.neutral || 0;
    if (surprise > 0.3 && neutral > 0.3) {
      score += 15;
    }

    if (gazeTracking.direction && gazeTracking.direction.includes('Left')) {
      score += 10;
    } else if (gazeTracking.direction && gazeTracking.direction.includes('Right')) {
      score += 10;
    }

    if (!gazeTracking.onScreen) {
      score += 8;
    }

    if (neutral > 0.7 && !gazeTracking.onScreen) {
      score += 20;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  calculateSleep(eyeAspectRatio = 0.3) {
    let score = 0;

    // EAR-based sleep scoring:
    // EAR < 0.10: Deep sleep/eyes completely closed (90 score)
    // EAR < 0.15: Eyes mostly closed/drowsy (70 score) 
    // EAR < 0.20: Eyes partially closed (50 score)
    // EAR < 0.25: Eyes slightly droopy (25 score)
    // EAR >= 0.25: Eyes open (0 score)

    if (eyeAspectRatio < 0.10) {
      score = 95; // Critical - eyes completely closed
    } else if (eyeAspectRatio < 0.15) {
      score = 80; // High drowsiness - this will trigger 10-second sleep detection
    } else if (eyeAspectRatio < 0.20) {
      score = 60; // Moderate drowsiness
    } else if (eyeAspectRatio < 0.25) {
      score = 30; // Light drowsiness
    } else if (eyeAspectRatio < 0.30) {
      score = 10; // Very slightly droopy
    } else {
      score = 0; // Alert eyes
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  calculateEngagement(focusScore, stressScore, sleepScore) {
    let score = focusScore;

    score -= stressScore * 0.4;
    score -= sleepScore * 0.5;

    if (focusScore > 70 && sleepScore < 20 && stressScore < 40) {
      score += 15;
    }

    if (stressScore > 70) {
      score -= 20;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Enhanced sleep detection using eye tracking data
   */
  calculateAdvancedSleep(eyeTrackingData = {}) {
    const { ear = {}, focusAnalysis = {} } = eyeTrackingData;
    const { smoothedEAR = 0.3 } = ear;
    const { state = 'focused' } = focusAnalysis;

    let score = 0;

    if (state === 'sleeping') {
      score = 85;
    } else if (smoothedEAR < 0.10) {
      score = 80;
    } else if (smoothedEAR < 0.15) {
      score = 60;
    } else if (smoothedEAR < 0.20) {
      score = 35;
    } else if (smoothedEAR < 0.25) {
      score = 15;
    } else {
      score = 0;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Enhanced focus detection using eye tracking stability
   */
  calculateAdvancedFocus(eyeTrackingData = {}, gazeTracking = {}, headPose = {}) {
    const { focusAnalysis = {} } = eyeTrackingData;
    const { focusScore = 50, state = 'focused' } = focusAnalysis;

    let score = focusScore;

    if (state === 'focused') {
      score += 10;
    } else if (state === 'distracted') {
      score -= 15;
    } else if (state === 'sleeping') {
      score -= 50;
    }

    if (!gazeTracking.onScreen) {
      score -= 20;
    }

    if (headPose.neckMovement === 'Significant') {
      score -= 10;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Enhanced focus detection using head pose data
   */
  calculateFocusWithHeadPose(headPoseData = {}, eyeTrackingData = {}, gazeTracking = {}) {
    const { direction = 'center', tilt = 'none', smoothedYaw = 0, smoothedPitch = 0 } = headPoseData;
    const { focusAnalysis = {} } = eyeTrackingData;
    const { focusScore = 50 } = focusAnalysis;

    let score = focusScore;

    if (direction === 'center') {
      score += 20;
    } else if (direction === 'left' || direction === 'right') {
      score -= 25;
    } else if (direction === 'up' || direction === 'down') {
      score -= 15;
    }

    if (tilt === 'none') {
      score += 10;
    } else {
      score -= 15;
    }

    const yawMagnitude = Math.abs(smoothedYaw);
    if (yawMagnitude > 30) {
      score -= 15;
    } else if (yawMagnitude > 15) {
      score -= 8;
    }

    const pitchMagnitude = Math.abs(smoothedPitch);
    if (pitchMagnitude > 30) {
      score -= 10;
    }

    if (!gazeTracking.onScreen) {
      score -= 20;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Enhanced confusion detection using head pose data
   */
  calculateConfusionWithHeadPose(headPoseData = {}, expressions = {}, eyeTrackingData = {}) {
    const { direction = 'center', tilt = 'none', smoothedRoll = 0 } = headPoseData;
    const { focusAnalysis = {} } = eyeTrackingData;
    const { state = 'focused' } = focusAnalysis;

    let score = 0;

    const surprise = expressions.surprised || 0;
    score += surprise * 50;

    if (direction === 'up' || direction === 'down') {
      score += 25;
    } else if (direction === 'left' || direction === 'right') {
      score += 15;
    }

    if (tilt !== 'none') {
      score += 12;
    }

    if (Math.abs(smoothedRoll) > 15) {
      score += 20;
    }

    if (state === 'distracted') {
      score += 15;
    }

    const neutral = expressions.neutral || 0;
    if (state === 'focused' && neutral > 0.7) {
      score -= 10;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  detectAnomaliesDebounced(focusScore, stressScore, confusionScore, sleepScore) {
    const now = Date.now();

    if (stressScore > 70) {
      if (now - this.alertDebounce.HIGH_STRESS_DETECTED > this.debounceInterval) {
        this.logEvent('HIGH_STRESS_DETECTED', { stressScore, frame: this.frameCount });
        this.alertDebounce.HIGH_STRESS_DETECTED = now;
      }
    }

    if (sleepScore > 75) {
      if (now - this.alertDebounce.DROWSINESS_ALERT > this.debounceInterval) {
        this.logEvent('DROWSINESS_ALERT', { sleepScore, frame: this.frameCount });
        this.alertDebounce.DROWSINESS_ALERT = now;
      }
    }

    if (confusionScore > 65) {
      if (now - this.alertDebounce.CONFUSION_DETECTED > this.debounceInterval) {
        this.logEvent('CONFUSION_DETECTED', { confusionScore, frame: this.frameCount });
        this.alertDebounce.CONFUSION_DETECTED = now;
      }
    }

    if (focusScore < 30) {
      if (now - this.alertDebounce.FOCUS_LOST > this.debounceInterval) {
        this.logEvent('FOCUS_LOST', { focusScore, frame: this.frameCount });
        this.alertDebounce.FOCUS_LOST = now;
      }
    }
  }

  logEvent(eventType, eventData = {}) {
    const event = {
      type: eventType,
      timestamp: Date.now(),
      frame: this.frameCount,
      data: eventData,
    };

    this.eventLog.push(event);

    if (this.eventLog.length > this.maxEventLogSize) {
      this.eventLog.shift();
    }

    return event;
  }

  recordHistory() {
    this.scoreHistory.focus.push(Math.round(this.sessionMetrics.focusScore));
    this.scoreHistory.stress.push(Math.round(this.sessionMetrics.stressScore));
    this.scoreHistory.confusion.push(Math.round(this.sessionMetrics.confusionScore));
    this.scoreHistory.engagement.push(Math.round(this.sessionMetrics.engagementScore));
    this.scoreHistory.sleep.push(Math.round(this.sessionMetrics.sleepScore));

    if (this.scoreHistory.focus.length > this.maxHistorySize) {
      this.scoreHistory.focus.shift();
      this.scoreHistory.stress.shift();
      this.scoreHistory.confusion.shift();
      this.scoreHistory.engagement.shift();
      this.scoreHistory.sleep.shift();
    }
  }

  getMetrics() {
    return {
      focusScore: Math.round(this.sessionMetrics.focusScore),
      stressScore: Math.round(this.sessionMetrics.stressScore),
      confusionScore: Math.round(this.sessionMetrics.confusionScore),
      engagementScore: Math.round(this.sessionMetrics.engagementScore),
      sleepScore: Math.round(this.sessionMetrics.sleepScore),
      frameCount: this.frameCount,
      sessionDuration: Math.round((Date.now() - this.sessionStartTime) / 1000),
      stats: {
        stressFrames: this.stressFrames,
        confusionFrames: this.confusionFrames,
        focusedFrames: this.focusedFrames,
        drowsyFrames: this.drowsyFrames,
        stressPercentage: this.frameCount > 0 ? Math.round((this.stressFrames / this.frameCount) * 100) : 0,
        confusionPercentage: this.frameCount > 0 ? Math.round((this.confusionFrames / this.frameCount) * 100) : 0,
        focusPercentage: this.frameCount > 0 ? Math.round((this.focusedFrames / this.frameCount) * 100) : 0,
        drowsyPercentage: this.frameCount > 0 ? Math.round((this.drowsyFrames / this.frameCount) * 100) : 0,
      },
      timestamp: this.sessionMetrics.timestamp,
    };
  }

  getTrends() {
    const getLast = (arr, n = 10) => arr.slice(-n);

    const avgOf = (arr) => {
      if (arr.length === 0) return 0;
      return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    };

    return {
      focusTrend: avgOf(getLast(this.scoreHistory.focus, 30)),
      stressTrend: avgOf(getLast(this.scoreHistory.stress, 30)),
      confusionTrend: avgOf(getLast(this.scoreHistory.confusion, 30)),
      engagementTrend: avgOf(getLast(this.scoreHistory.engagement, 30)),
      sleepTrend: avgOf(getLast(this.scoreHistory.sleep, 30)),
    };
  }

  getRecentEvents(limit = 20) {
    return this.eventLog.slice(-limit).reverse();
  }

  resetSession() {
    this.sessionMetrics = {
      focusScore: 50,
      stressScore: 0,
      confusionScore: 0,
      engagementScore: 80,
      sleepScore: 0,
      timestamp: Date.now(),
    };

    this.frameCount = 0;
    this.stressFrames = 0;
    this.confusionFrames = 0;
    this.focusedFrames = 0;
    this.drowsyFrames = 0;

    this.scoreHistory = {
      focus: [50],
      stress: [0],
      confusion: [0],
      engagement: [80],
      sleep: [0],
    };

    this.rollingBuffers = {
      focus: [],
      stress: [],
      confusion: [],
      engagement: [],
      sleep: [],
      confidence: [],
    };

    this.eventLog = [];
    this.sessionStartTime = Date.now();

    this.alertDebounce = {
      HIGH_STRESS_DETECTED: 0,
      DROWSINESS_ALERT: 0,
      CONFUSION_DETECTED: 0,
      FOCUS_LOST: 0,
    };

    this.logEvent('SESSION_RESET', {
      timestamp: Date.now(),
    });

    return {
      status: 'reset',
      metrics: this.getMetrics(),
    };
  }

  getSessionSummary() {
    const metrics = this.getMetrics();
    const trends = this.getTrends();

    return {
      duration: metrics.sessionDuration,
      frameCount: this.frameCount,
      averageEngagement: Math.round(
        this.scoreHistory.engagement.reduce((a, b) => a + b, 0) /
        this.scoreHistory.engagement.length
      ),
      peakStress: Math.max(...this.scoreHistory.stress),
      peakConfusion: Math.max(...this.scoreHistory.confusion),
      averageFocus: Math.round(
        this.scoreHistory.focus.reduce((a, b) => a + b, 0) /
        this.scoreHistory.focus.length
      ),
      stats: metrics.stats,
      trends,
      eventCount: this.eventLog.length,
    };
  }
}
