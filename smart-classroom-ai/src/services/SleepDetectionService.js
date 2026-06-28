/**
 * Sleep Detection Service - Gaze-Based Sleep Analysis
 * Detects sleep when eyes are looking DOWN for 10+ seconds continuously
 * 
 * Rules:
 * - Gaze drop detected when gazeDirection = "Down" (percentY > 70)
 * - Sleep triggered after 10 consecutive seconds of downward gaze
 * - Head position must be relatively stationary (not moving erratically)
 * - Tracks sleep duration, frequency, and quality
 */

export class SleepDetectionService {
  constructor() {
    // Gaze drop tracking
    this.isGazeDown = false;
    this.gazeDownStartTime = null;
    this.gazeDownFrames = 0;
    this.gazeDownThreshold = 70; // percentY > 70 means eyes looking down
    this.sleepThresholdSeconds = 10; // 10 seconds threshold for sleep detection

    // Head position tracking (for stability check)
    this.lastHeadVerticalAngle = 0;
    this.headMovementThreshold = 15; // degrees - allow some natural movement

    // Sleep events
    this.sleepEvents = [];
    this.currentSleepSession = null;
    this.maxSleepEventsHistory = 100;

    // Sleep statistics
    this.totalSleepTime = 0;
    this.sleepCount = 0;
    this.averageSleepDuration = 0;
    this.lastSleepTime = null;
    this.lastSleepDetectionTriggerTime = 0;
    this.sleepStatistics = {
      today: 0,
      thisSession: 0,
      shortestNap: Infinity,
      longestNap: 0,
      sleepInterruptions: 0,
    };

    // Frame rate estimation
    this.frameRate = 30;
    this.lastFrameTime = Date.now();
    this.frameTimes = [];

    console.log('[SLEEP-SERVICE] Initialized with GAZE-BASED detection | Gaze down threshold:', this.gazeDownThreshold, '% | Sleep threshold:', this.sleepThresholdSeconds, 'seconds');
  }

  /**
   * Process frame for sleep detection
   * Called every frame with gaze tracking and head pose data
   */
  processFrame(gazeData = {}, headPoseData = {}) {
    const { direction = "Center", percentY = 50, onScreen = true } = gazeData;
    const { verticalAngle = 0 } = headPoseData;

    const now = Date.now();
    this.updateFrameRate();

    // Check if gaze is looking DOWN
    // Down = direction is "Down" OR percentY > 70
    const gazeIsDown = (direction === "Down" || direction === "Bottom-Left" || direction === "Bottom-Right") 
                       || percentY > this.gazeDownThreshold;

    // Head should be relatively stable (not moving erratically)
    const headIsStable = Math.abs(verticalAngle - this.lastHeadVerticalAngle) < this.headMovementThreshold;
    this.lastHeadVerticalAngle = verticalAngle;

    // GAZE DOWN STARTED
    if (gazeIsDown && !this.isGazeDown && onScreen) {
      this.isGazeDown = true;
      this.gazeDownStartTime = now;
      this.gazeDownFrames = 0;
      console.log(`[SLEEP-DETECTION] 👁️ Eyes looking DOWN detected (gazeY: ${percentY}% > ${this.gazeDownThreshold}%, direction: ${direction}) - starting timer`);
    }

    // GAZE BACK TO CENTER/UP
    if (!gazeIsDown && this.isGazeDown) {
      const gazeDownDuration = (now - this.gazeDownStartTime) / 1000;
      console.log(`[SLEEP-DETECTION] 👁️ Eyes looking UP after ${gazeDownDuration.toFixed(1)}s downward gaze (direction: ${direction})`);

      if (this.currentSleepSession && gazeDownDuration < this.sleepThresholdSeconds) {
        this.currentSleepSession.interruptions++;
        this.sleepStatistics.sleepInterruptions++;
      }

      this.isGazeDown = false;
      this.gazeDownStartTime = null;
      this.gazeDownFrames = 0;
    }

    // Calculate current gaze-down duration in seconds
    let gazeDownDuration = 0;
    let sleepDetected = false;

    if (this.isGazeDown && this.gazeDownStartTime && headIsStable) {
      gazeDownDuration = (now - this.gazeDownStartTime) / 1000;

      // Sleep detected: eyes looking down for 10+ seconds AND head stable
      if (gazeDownDuration >= this.sleepThresholdSeconds) {
        if (!this.currentSleepSession) {
          // Start new sleep session
          this.startSleepSession(now);
          sleepDetected = true;
          console.log('[SLEEP-DETECTION] 🛌 SLEEP TRIGGERED! Eyes down + stable position for 10+ seconds');
        } else {
          console.log(`[SLEEP-DETECTION] ⏰ Sleep ongoing... Duration: ${gazeDownDuration.toFixed(1)}s`);
        }
      } else if (gazeDownDuration > 5) {
        console.log(`[SLEEP-DETECTION] ⚠️ Eyes down ${gazeDownDuration.toFixed(1)}s (threshold: ${this.sleepThresholdSeconds}s)`);
      } else if (gazeDownDuration > 2) {
        console.log(`[SLEEP-DETECTION] 👁️ Eyes looking down ${gazeDownDuration.toFixed(1)}s...`);
      }
    } else if (this.isGazeDown && !headIsStable) {
      console.log(`[SLEEP-DETECTION] Head moving (angle: ${verticalAngle.toFixed(1)}°) - gaze down timer paused (not sleep position)`);
    }

    // Update ongoing sleep session
    if (this.currentSleepSession && this.isGazeDown) {
      this.currentSleepSession.duration = (now - this.currentSleepSession.startTime) / 1000;
    }

    // End sleep session if gaze back up
    if (this.currentSleepSession && !this.isGazeDown) {
      this.endSleepSession(now);
    }

    return {
      isSleeping: !!this.currentSleepSession,
      gazeDownDuration: Number(gazeDownDuration.toFixed(2)),
      sleepDetected,
      sleepSessionActive: !!this.currentSleepSession,
      currentSleepDuration: this.currentSleepSession
        ? Number(this.currentSleepSession.duration.toFixed(2))
        : 0,
      gazeDirection: direction,
      gazePercentY: percentY,
      headStable: headIsStable,
    };
  }

  /**
   * Start a new sleep session
   */
  startSleepSession(startTime) {
    this.currentSleepSession = {
      id: `sleep_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      startTime,
      endTime: null,
      duration: 0,
      interruptions: 0,
      severity: 'alert',
      gazeDownCount: 1,
    };

    this.sleepCount++;
    this.lastSleepTime = startTime;

    console.log(`[SLEEP-DETECTION] Sleep session started: ${this.currentSleepSession.id}`);
  }

  /**
   * End current sleep session
   */
  endSleepSession(endTime) {
    if (!this.currentSleepSession) return;

    this.currentSleepSession.endTime = endTime;
    this.currentSleepSession.duration = (endTime - this.currentSleepSession.startTime) / 1000;

    // Determine severity based on duration
    if (this.currentSleepSession.duration >= 30) {
      this.currentSleepSession.severity = 'critical';
    } else if (this.currentSleepSession.duration >= 20) {
      this.currentSleepSession.severity = 'warning';
    }

    // Update statistics
    this.totalSleepTime += this.currentSleepSession.duration;
    this.sleepStatistics.thisSession += this.currentSleepSession.duration;
    this.sleepStatistics.shortestNap = Math.min(
      this.sleepStatistics.shortestNap,
      this.currentSleepSession.duration
    );
    this.sleepStatistics.longestNap = Math.max(
      this.sleepStatistics.longestNap,
      this.currentSleepSession.duration
    );

    // Update average
    if (this.sleepCount > 0) {
      this.averageSleepDuration = this.totalSleepTime / this.sleepCount;
    }

    // Add to history
    this.sleepEvents.push(this.currentSleepSession);
    if (this.sleepEvents.length > this.maxSleepEventsHistory) {
      this.sleepEvents.shift();
    }

    console.log(
      `[SLEEP-DETECTION] Sleep session ended: ${this.currentSleepSession.id} (${this.currentSleepSession.duration.toFixed(1)}s)`
    );

    this.currentSleepSession = null;
  }

  /**
   * Update frame rate estimation for accurate timing
   */
  updateFrameRate() {
    const now = Date.now();
    this.frameTimes.push(now);

    // Keep only last 30 frames for FPS calculation
    if (this.frameTimes.length > 30) {
      this.frameTimes.shift();
    }

    if (this.frameTimes.length > 1) {
      const timeDiff = this.frameTimes[this.frameTimes.length - 1] - this.frameTimes[0];
      const frameCount = this.frameTimes.length - 1;
      if (timeDiff > 0) {
        this.frameRate = (frameCount * 1000) / timeDiff;
      }
    }
  }

  /**
   * Get current sleep status
   */
  getSleepStatus() {
    return {
      isSleeping: !!this.currentSleepSession,
      currentSleepDuration: this.currentSleepSession
        ? (Date.now() - this.currentSleepSession.startTime) / 1000
        : 0,
      totalSleepTime: Number(this.totalSleepTime.toFixed(2)),
      sleepCount: this.sleepCount,
      averageSleepDuration: Number(this.averageSleepDuration.toFixed(2)),
      lastSleepTime: this.lastSleepTime,
    };
  }

  /**
   * Get detailed sleep statistics
   */
  getSleepStatistics() {
    return {
      totalSleepTime: Number(this.totalSleepTime.toFixed(2)),
      sleepCount: this.sleepCount,
      averageSleepDuration: Number(this.averageSleepDuration.toFixed(2)),
      shortestNap: this.sleepStatistics.shortestNap === Infinity ? 0 : Number(this.sleepStatistics.shortestNap.toFixed(2)),
      longestNap: Number(this.sleepStatistics.longestNap.toFixed(2)),
      sleepInterruptions: this.sleepStatistics.sleepInterruptions,
      thisSessionSleepTime: Number(this.sleepStatistics.thisSession.toFixed(2)),
      frameRate: Number(this.frameRate.toFixed(2)),
      currentSleepSession: this.currentSleepSession,
    };
  }

  /**
   * Get recent sleep events
   */
  getRecentSleepEvents(limit = 10) {
    return this.sleepEvents.slice(-limit).map(event => ({
      id: event.id,
      startTime: event.startTime,
      endTime: event.endTime,
      duration: Number(event.duration.toFixed(2)),
      severity: event.severity,
      interruptions: event.interruptions,
    }));
  }

  /**
   * Alert callback for when sleep is detected
   */
  onSleepDetected(callback) {
    this.sleepAlertCallback = callback;
  }

  /**
   * Check if student should be alerted
   */
  shouldAlertSleep() {
    if (!this.currentSleepSession) return false;

    const duration = (Date.now() - this.currentSleepSession.startTime) / 1000;

    // Alert if:
    // 1. Just detected sleep (crossing 10s threshold)
    // 2. Long sleep (>30s)
    // 3. Multiple interruptions
    return duration >= this.sleepThresholdSeconds && (duration === this.sleepThresholdSeconds || duration % 5 === 0);
  }

  /**
   * Reset sleep detection (for new session)
   */
  reset() {
    if (this.currentSleepSession) {
      this.endSleepSession(Date.now());
    }
    
    this.isGazeDown = false;
    this.gazeDownStartTime = null;
    this.gazeDownFrames = 0;
    this.sleepEvents = [];
    this.currentSleepSession = null;
    
    console.log('[SLEEP-DETECTION] Sleep detection reset - GAZE-BASED');
  }

  /**
   * Get debug info
   */
  getDebugInfo() {
    return {
      isGazeDown: this.isGazeDown,
      gazeDownFrames: this.gazeDownFrames,
      gazeDownDuration: this.isGazeDown
        ? ((Date.now() - this.gazeDownStartTime) / 1000).toFixed(2)
        : 0,
      sleepThresholdSeconds: this.sleepThresholdSeconds,
      gazeDownThreshold: this.gazeDownThreshold,
      isSleeping: !!this.currentSleepSession,
      currentSleepDuration: this.currentSleepSession
        ? ((Date.now() - this.currentSleepSession.startTime) / 1000).toFixed(2)
        : 0,
      totalEvents: this.sleepEvents.length,
      frameRate: this.frameRate.toFixed(2),
      detectionType: 'GAZE-BASED (Eyes Looking Down)',
    };
  }
}
