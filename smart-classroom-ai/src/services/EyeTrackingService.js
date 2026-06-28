/**
 * Eye Tracking Service - Advanced Eye Analysis
 * Accurate EAR calculation, blink detection, eye closure tracking, gaze analysis
 */

export class EyeTrackingService {
  constructor() {
    this.earHistory = [];
    this.blinkEvents = [];
    this.eyeClosureDuration = 0;
    this.isBlinking = false;
    this.blinkThreshold = 0.18;
    this.blinkCooldown = 100;
    this.lastBlinkTime = 0;
    this.maxHistorySize = 30;
    this.frameCount = 0;

    // Smoothing
    this.smoothedEAR = 0.35;
    this.smoothingFactor = 0.7;

    // Gaze stability
    this.gazeHistory = [];
    this.gazeStability = 100;
    this.maxGazeHistory = 10;

    // State tracking
    this.currentState = "focused";
    this.stateChangeThreshold = 15;
    this.focusedFrames = 0;
    this.distractedFrames = 0;
    this.sleepingFrames = 0;

    // Calibration
    this.calibration = {
      earOpen: 0.35,
      earClosed: 0.1,
      gazeStabilityThreshold: 8,
    };
  }

  /**
   * Calculate Eye Aspect Ratio (EAR) - Accurate version
   * Uses precise distance calculations
   */
  calculateEAR(landmarks) {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const leftEAR = this.earForEye(leftEye);
    const rightEAR = this.earForEye(rightEye);

    const avgEAR = (leftEAR + rightEAR) / 2;

    this.earHistory.push(avgEAR);
    if (this.earHistory.length > this.maxHistorySize) {
      this.earHistory.shift();
    }

    this.smoothedEAR = this.smoothedEAR * this.smoothingFactor + avgEAR * (1 - this.smoothingFactor);

    return {
      leftEAR: Number(leftEAR.toFixed(4)),
      rightEAR: Number(rightEAR.toFixed(4)),
      avgEAR: Number(avgEAR.toFixed(4)),
      smoothedEAR: Number(this.smoothedEAR.toFixed(4)),
    };
  }

  /**
   * EAR calculation for single eye
   */
  earForEye(eye) {
    const p2_p6 = this.euclideanDistance(eye[1], eye[5]);
    const p3_p5 = this.euclideanDistance(eye[2], eye[4]);
    const p1_p4 = this.euclideanDistance(eye[0], eye[3]);

    return (p2_p6 + p3_p5) / (2 * p1_p4);
  }

  /**
   * Euclidean distance between two points
   */
  euclideanDistance(p1, p2) {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }

  /**
   * Detect blink event
   * ⚠️ IMPORTANT: Blinks are only 100-150ms. If eyes stay closed longer, it's sleep, not a blink!
   */
  detectBlink(smoothedEAR) {
    const now = Date.now();
    const timeSinceLastBlink = now - this.lastBlinkTime;
    const MAX_BLINK_DURATION = 200; // Blinks are max 200ms; longer = sleep

    if (smoothedEAR < this.blinkThreshold && !this.isBlinking && timeSinceLastBlink > this.blinkCooldown) {
      this.isBlinking = true;
      this.eyeClosureDuration = 1;
      this.lastBlinkTime = now;

      const blinkEvent = {
        time: now,
        frame: this.frameCount,
        duration: 0,
      };

      this.blinkEvents.push(blinkEvent);
      if (this.blinkEvents.length > 100) {
        this.blinkEvents.shift();
      }

      return { blinked: true, duration: 0 };
    }

    if (smoothedEAR < this.blinkThreshold && this.isBlinking) {
      this.eyeClosureDuration++;
    }

    // CRITICAL: Clear blink flag if eye closure exceeds max blink duration
    // This allows sleep detection to work (prolonged closure = sleep, not blink)
    if (this.isBlinking && this.eyeClosureDuration > MAX_BLINK_DURATION / 33) {
      console.log('[BLINK-TO-SLEEP] Eye closure too long for blink, clearing blink flag for sleep detection');
      this.isBlinking = false;
    }

    if (smoothedEAR >= this.blinkThreshold && this.isBlinking) {
      this.isBlinking = false;
      const lastBlink = this.blinkEvents[this.blinkEvents.length - 1];
      if (lastBlink) {
        lastBlink.duration = this.eyeClosureDuration;
      }
      return { blinked: false, duration: this.eyeClosureDuration };
    }

    return { blinked: false, duration: 0 };
  }

  /**
   * Track gaze stability
   */
  trackGazeStability(gazeTracking) {
    this.gazeHistory.push({
      x: gazeTracking.percentX,
      y: gazeTracking.percentY,
    });

    if (this.gazeHistory.length > this.maxGazeHistory) {
      this.gazeHistory.shift();
    }

    if (this.gazeHistory.length < 3) {
      this.gazeStability = 100;
      return 100;
    }

    let variance = 0;
    const meanX = this.gazeHistory.reduce((a, b) => a + b.x, 0) / this.gazeHistory.length;
    const meanY = this.gazeHistory.reduce((a, b) => a + b.y, 0) / this.gazeHistory.length;

    for (let gaze of this.gazeHistory) {
      variance += Math.pow(gaze.x - meanX, 2) + Math.pow(gaze.y - meanY, 2);
    }

    variance /= this.gazeHistory.length;
    const stdDev = Math.sqrt(variance);

    this.gazeStability = Math.max(0, 100 - stdDev * 5);

    return Number(this.gazeStability.toFixed(2));
  }

  /**
   * Analyze focus state
   */
  analyzeFocusState(earData, gazeTracking, headPose) {
    let focusScore = 80;

    // EAR analysis
    const earRatio = (earData.smoothedEAR - this.calibration.earClosed) / (this.calibration.earOpen - this.calibration.earClosed);
    if (earRatio < 0.3) {
      focusScore -= 30;
    } else if (earRatio < 0.5) {
      focusScore -= 15;
    }

    // Gaze analysis
    if (!gazeTracking.onScreen) {
      focusScore -= 25;
    } else if (gazeTracking.direction !== "Center" && gazeTracking.direction !== "Up" && gazeTracking.direction !== "Down") {
      focusScore -= 10;
    }

    // Head pose analysis
    if (headPose.horizontalAngle > 25 || headPose.horizontalAngle < -25) {
      focusScore -= 15;
    }
    if (headPose.verticalAngle > 25 || headPose.verticalAngle < -25) {
      focusScore -= 10;
    }

    // Gaze stability bonus
    if (this.gazeStability > 80) {
      focusScore += 10;
    }

    focusScore = Math.max(0, Math.min(100, focusScore));

    // Determine state
    if (earData.smoothedEAR < 0.12) {
      this.currentState = "sleeping";
      this.sleepingFrames++;
    } else if (focusScore > 70 && gazeTracking.onScreen) {
      this.currentState = "focused";
      this.focusedFrames++;
    } else {
      this.currentState = "distracted";
      this.distractedFrames++;
    }

    return {
      state: this.currentState,
      focusScore: Math.round(focusScore),
      gazeStability: Math.round(this.gazeStability),
    };
  }

  /**
   * Get blink rate per minute
   */
  getBlinkRate(windowSeconds = 60) {
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;

    const recentBlinks = this.blinkEvents.filter(b => b.time > windowStart);
    const blinkRate = (recentBlinks.length / windowSeconds) * 60;

    return Number(blinkRate.toFixed(2));
  }

  /**
   * Get average blink duration
   */
  getAverageBinkDuration() {
    if (this.blinkEvents.length === 0) return 0;

    const validBlinks = this.blinkEvents.filter(b => b.duration > 0);
    if (validBlinks.length === 0) return 0;

    const totalDuration = validBlinks.reduce((a, b) => a + b.duration, 0);
    return Number((totalDuration / validBlinks.length).toFixed(2));
  }

  /**
   * Get eye state summary
   */
  getEyeStateSummary() {
    const total = this.focusedFrames + this.distractedFrames + this.sleepingFrames;
    const ratio = total > 0 ? 100 : 0;

    return {
      focusedPercentage: total > 0 ? Math.round((this.focusedFrames / total) * ratio) : 0,
      distractedPercentage: total > 0 ? Math.round((this.distractedFrames / total) * ratio) : 0,
      sleepingPercentage: total > 0 ? Math.round((this.sleepingFrames / total) * ratio) : 0,
      totalFrames: total,
    };
  }

  /**
   * Calibrate for lighting conditions
   */
  calibrate(currentEAR, state) {
    if (state === "open") {
      this.calibration.earOpen = Math.max(this.calibration.earOpen, currentEAR);
    } else if (state === "closed") {
      this.calibration.earClosed = Math.min(this.calibration.earClosed, currentEAR);
    }
  }

  /**
   * Process frame
   */
  processFrame(landmarks, gazeTracking, headPose) {
    this.frameCount++;

    const earData = this.calculateEAR(landmarks);
    const blinkEvent = this.detectBlink(earData.smoothedEAR);
    const gazeStability = this.trackGazeStability(gazeTracking);
    const focusAnalysis = this.analyzeFocusState(earData, gazeTracking, headPose);

    return {
      ear: earData,
      blink: blinkEvent,
      gazeStability,
      focusAnalysis,
      blinkRate: this.getBlinkRate(),
      averageBinkDuration: this.getAverageBinkDuration(),
    };
  }

  /**
   * Reset session
   */
  resetSession() {
    this.earHistory = [];
    this.blinkEvents = [];
    this.eyeClosureDuration = 0;
    this.isBlinking = false;
    this.lastBlinkTime = 0;
    this.frameCount = 0;
    this.smoothedEAR = 0.35;
    this.gazeHistory = [];
    this.gazeStability = 100;
    this.currentState = "focused";
    this.focusedFrames = 0;
    this.distractedFrames = 0;
    this.sleepingFrames = 0;
  }
}
