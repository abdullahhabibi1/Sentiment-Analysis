/**
 * Head Pose Estimation Service - Production Grade
 * Detects: left, right, up, down, tilt with smoothing & stabilization
 */

export class HeadPoseService {
  constructor() {
    // Smoothing configuration
    this.smoothingFactor = 0.8;
    this.stabilizationFrames = 8;
    this.historySize = 15;

    // Current pose state
    this.currentPose = {
      yaw: 0,
      pitch: 0,
      roll: 0,
      smoothedYaw: 0,
      smoothedPitch: 0,
      smoothedRoll: 0,
      direction: 'center',
      tilt: 'none',
      timestamp: Date.now(),
    };

    // Historical data for smoothing
    this.poseHistory = {
      yaw: [0],
      pitch: [0],
      roll: [0],
    };

    // State tracking
    this.stateHistory = [];
    this.stateChangeThreshold = 8;
    this.framesSinceStateChange = 0;

    // Metrics
    this.frameCount = 0;
    this.leftCount = 0;
    this.rightCount = 0;
    this.upCount = 0;
    this.downCount = 0;
    this.tilLeftCount = 0;
    this.tilRightCount = 0;
    this.frontCount = 0;

    // Calibration for different face sizes
    this.calibration = {
      noseToChinRatio: 1.0,
      eyeSpacingRatio: 1.0,
      faceWidth: 100,
      faceHeight: 120,
    };

    // Thresholds (in degrees)
    this.thresholds = {
      yawLeft: -15,
      yawRight: 15,
      pitchUp: -12,
      pitchDown: 12,
      rollLeft: -8,
      rollRight: 8,
    };

    // Movement detection
    this.lastSignificantMovement = 0;
    this.movementThreshold = 8;
    this.movementCooldown = 100;
  }

  /**
   * Main processing function
   */
  processFrame(landmarks) {
    this.frameCount++;

    const pose = this.estimateHeadPose(landmarks);

    this.applySmoothing(pose);
    this.updateStateHistory();
    this.detectMovement();
    this.updateMetrics();

    return this.currentPose;
  }

  /**
   * Estimate head pose using facial landmarks
   */
  estimateHeadPose(landmarks) {
    const nose = landmarks.getNose();
    const jaw = landmarks.getJawOutline();
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();
    const mouth = landmarks.getMouth();

    // Key points for pose estimation
    const noseBase = nose[0];
    const noseTip = nose[3];
    const chinPoint = jaw[8];
    const leftJaw = jaw[0];
    const rightJaw = jaw[16];
    const leftOuterEye = leftEye[0];
    const rightOuterEye = rightEye[3];
    const mouthLeft = mouth[0];
    const mouthRight = mouth[6];

    // Calculate Yaw (left/right rotation)
    const yaw = this.calculateYaw(
      noseTip,
      leftJaw,
      rightJaw,
      leftOuterEye,
      rightOuterEye
    );

    // Calculate Pitch (up/down rotation)
    const pitch = this.calculatePitch(
      noseBase,
      noseTip,
      chinPoint,
      leftEye,
      rightEye
    );

    // Calculate Roll (tilt left/right)
    const roll = this.calculateRoll(leftOuterEye, rightOuterEye, mouthLeft, mouthRight);

    return {
      yaw: Number(yaw.toFixed(2)),
      pitch: Number(pitch.toFixed(2)),
      roll: Number(roll.toFixed(2)),
    };
  }

  /**
   * Calculate Yaw angle (left/right rotation)
   * Uses nose position relative to face center
   */
  calculateYaw(noseTip, leftJaw, rightJaw, leftEye, rightEye) {
    const faceCenter = (leftJaw.x + rightJaw.x) / 2;
    const noseDelta = noseTip.x - faceCenter;

    const eyeDistance = rightEye.x - leftEye.x;
    const jawDistance = rightJaw.x - leftJaw.x;
    const faceWidth = Math.max(eyeDistance, jawDistance);

    const noseOffset = noseDelta / faceWidth;

    return noseOffset * 35;
  }

  /**
   * Calculate Pitch angle (up/down rotation)
   * Uses nose height relative to eyes and chin
   */
  calculatePitch(noseBase, noseTip, chinPoint, leftEye, rightEye) {
    const eyeLevel = (leftEye[2].y + rightEye[2].y) / 2;
    const noseLevel = (noseBase.y + noseTip.y) / 2;
    const chinLevel = chinPoint.y;

    const noseToEyeDist = Math.abs(eyeLevel - noseLevel);
    const noseToChinDist = Math.abs(chinLevel - noseLevel);
    const totalFaceHeight = chinLevel - eyeLevel;

    if (totalFaceHeight === 0) return 0;

    const pitchRatio = (noseToEyeDist - noseToChinDist) / totalFaceHeight;

    return pitchRatio * 40;
  }

  /**
   * Calculate Roll angle (head tilt)
   * Uses eye-mouth alignment
   */
  calculateRoll(leftEye, rightEye, mouthLeft, mouthRight) {
    const eyeAngle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
    const mouthAngle = Math.atan2(mouthRight.y - mouthLeft.y, mouthRight.x - mouthLeft.x);

    const rollAngle = (eyeAngle - mouthAngle) * (180 / Math.PI);

    return Math.max(-30, Math.min(30, rollAngle));
  }

  /**
   * Apply exponential smoothing + rolling buffer
   */
  applySmoothing(pose) {
    this.poseHistory.yaw.push(pose.yaw);
    this.poseHistory.pitch.push(pose.pitch);
    this.poseHistory.roll.push(pose.roll);

    if (this.poseHistory.yaw.length > this.historySize) {
      this.poseHistory.yaw.shift();
      this.poseHistory.pitch.shift();
      this.poseHistory.roll.shift();
    }

    const avgYaw = this.poseHistory.yaw.reduce((a, b) => a + b, 0) / this.poseHistory.yaw.length;
    const avgPitch = this.poseHistory.pitch.reduce((a, b) => a + b, 0) / this.poseHistory.pitch.length;
    const avgRoll = this.poseHistory.roll.reduce((a, b) => a + b, 0) / this.poseHistory.roll.length;

    this.currentPose.smoothedYaw =
      this.currentPose.smoothedYaw * this.smoothingFactor + avgYaw * (1 - this.smoothingFactor);

    this.currentPose.smoothedPitch =
      this.currentPose.smoothedPitch * this.smoothingFactor + avgPitch * (1 - this.smoothingFactor);

    this.currentPose.smoothedRoll =
      this.currentPose.smoothedRoll * this.smoothingFactor + avgRoll * (1 - this.smoothingFactor);

    this.currentPose.yaw = pose.yaw;
    this.currentPose.pitch = pose.pitch;
    this.currentPose.roll = pose.roll;
    this.currentPose.timestamp = Date.now();
  }

  /**
   * Update direction and tilt based on smoothed angles
   */
  updateStateHistory() {
    const direction = this.getDirection(
      this.currentPose.smoothedYaw,
      this.currentPose.smoothedPitch
    );
    const tilt = this.getTilt(this.currentPose.smoothedRoll);

    const newState = `${direction}_${tilt}`;

    if (
      this.stateHistory.length === 0 ||
      this.stateHistory[this.stateHistory.length - 1] !== newState
    ) {
      this.stateHistory.push(newState);
      if (this.stateHistory.length > this.stabilizationFrames) {
        this.stateHistory.shift();
      }
    }

    this.framesSinceStateChange++;

    if (
      this.stateHistory.length >= this.stateChangeThreshold &&
      this.framesSinceStateChange > this.stabilizationFrames
    ) {
      const isSameState = this.stateHistory.every(s => s === newState);

      if (isSameState) {
        this.currentPose.direction = direction;
        this.currentPose.tilt = tilt;
        this.framesSinceStateChange = 0;
      }
    }
  }

  /**
   * Get direction (left, right, up, down, center)
   */
  getDirection(yaw, pitch) {
    const absYaw = Math.abs(yaw);
    const absPitch = Math.abs(pitch);

    if (absYaw > absPitch) {
      if (yaw < this.thresholds.yawLeft) return 'left';
      if (yaw > this.thresholds.yawRight) return 'right';
    } else {
      if (pitch < this.thresholds.pitchUp) return 'up';
      if (pitch > this.thresholds.pitchDown) return 'down';
    }

    return 'center';
  }

  /**
   * Get tilt (left, right, none)
   */
  getTilt(roll) {
    if (roll < this.thresholds.rollLeft) return 'tilt-left';
    if (roll > this.thresholds.rollRight) return 'tilt-right';
    return 'none';
  }

  /**
   * Detect significant head movement
   */
  detectMovement() {
    const now = Date.now();
    const timeSinceLastMovement = now - this.lastSignificantMovement;

    if (timeSinceLastMovement < this.movementCooldown) {
      return false;
    }

    const yawDelta = Math.abs(this.currentPose.yaw - (this.poseHistory.yaw[Math.max(0, this.poseHistory.yaw.length - 3)] || 0));
    const pitchDelta = Math.abs(this.currentPose.pitch - (this.poseHistory.pitch[Math.max(0, this.poseHistory.pitch.length - 3)] || 0));

    if (yawDelta > this.movementThreshold || pitchDelta > this.movementThreshold) {
      this.lastSignificantMovement = now;
      return true;
    }

    return false;
  }

  /**
   * Update metrics counters
   */
  updateMetrics() {
    switch (this.currentPose.direction) {
      case 'left':
        this.leftCount++;
        break;
      case 'right':
        this.rightCount++;
        break;
      case 'up':
        this.upCount++;
        break;
      case 'down':
        this.downCount++;
        break;
      case 'center':
        this.frontCount++;
        break;
    }

    if (this.currentPose.tilt === 'tilt-left') {
      this.tilLeftCount++;
    } else if (this.currentPose.tilt === 'tilt-right') {
      this.tilRightCount++;
    }
  }

  /**
   * Get pose metrics summary
   */
  getPoseMetrics() {
    const total = this.frameCount;

    return {
      frameCount: total,
      lookingLeft: total > 0 ? Math.round((this.leftCount / total) * 100) : 0,
      lookingRight: total > 0 ? Math.round((this.rightCount / total) * 100) : 0,
      lookingUp: total > 0 ? Math.round((this.upCount / total) * 100) : 0,
      lookingDown: total > 0 ? Math.round((this.downCount / total) * 100) : 0,
      lookingCenter: total > 0 ? Math.round((this.frontCount / total) * 100) : 0,
      tiltedLeft: total > 0 ? Math.round((this.tilLeftCount / total) * 100) : 0,
      tiltedRight: total > 0 ? Math.round((this.tilRightCount / total) * 100) : 0,
      currentPose: this.currentPose,
    };
  }

  /**
   * Get pose analysis for focus/attention
   */
  analyzePoseAttention() {
    const pose = this.currentPose;
    let attentionScore = 80;

    if (pose.direction === 'left' || pose.direction === 'right') {
      attentionScore -= 20;
    } else if (pose.direction === 'up' || pose.direction === 'down') {
      attentionScore -= 15;
    } else if (pose.direction === 'center') {
      attentionScore += 15;
    }

    if (pose.tilt !== 'none') {
      attentionScore -= 10;
    }

    const yawMagnitude = Math.abs(pose.smoothedYaw);
    if (yawMagnitude > 30) {
      attentionScore -= 10;
    }

    return Math.max(0, Math.min(100, attentionScore));
  }

  /**
   * Get pose analysis for confusion
   */
  analyzePoseConfusion() {
    const pose = this.currentPose;
    let confusionScore = 0;

    if (pose.direction === 'up') {
      confusionScore += 20;
    } else if (pose.direction === 'down') {
      confusionScore += 15;
    }

    if (Math.abs(pose.smoothedRoll) > 12) {
      confusionScore += 15;
    }

    const yawMagnitude = Math.abs(pose.smoothedYaw);
    if (yawMagnitude > 35) {
      confusionScore += 10;
    }

    return Math.max(0, Math.min(100, confusionScore));
  }

  /**
   * Get stability score (0-100)
   * Based on variance in pose angles
   */
  getStabilityScore() {
    if (this.poseHistory.yaw.length < 3) return 100;

    const calculateVariance = (arr) => {
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      const variance = arr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / arr.length;
      return Math.sqrt(variance);
    };

    const yawVar = calculateVariance(this.poseHistory.yaw);
    const pitchVar = calculateVariance(this.poseHistory.pitch);
    const rollVar = calculateVariance(this.poseHistory.roll);

    const totalVar = (yawVar + pitchVar + rollVar) / 3;
    const stability = Math.max(0, 100 - totalVar * 10);

    return Number(stability.toFixed(2));
  }

  /**
   * Calibrate for different face sizes
   */
  calibrateFromLandmarks(landmarks) {
    const jaw = landmarks.getJawOutline();
    const eyes = landmarks.getLeftEye();

    const faceWidth = Math.abs(jaw[16].x - jaw[0].x);
    const faceHeight = Math.abs(jaw[8].y - eyes[2].y);

    this.calibration.faceWidth = faceWidth;
    this.calibration.faceHeight = faceHeight;
    this.calibration.noseToChinRatio = faceHeight / faceWidth;
  }

  /**
   * Reset session
   */
  resetSession() {
    this.frameCount = 0;
    this.leftCount = 0;
    this.rightCount = 0;
    this.upCount = 0;
    this.downCount = 0;
    this.tilLeftCount = 0;
    this.tilRightCount = 0;
    this.frontCount = 0;
    this.poseHistory = {
      yaw: [0],
      pitch: [0],
      roll: [0],
    };
    this.stateHistory = [];
    this.currentPose = {
      yaw: 0,
      pitch: 0,
      roll: 0,
      smoothedYaw: 0,
      smoothedPitch: 0,
      smoothedRoll: 0,
      direction: 'center',
      tilt: 'none',
      timestamp: Date.now(),
    };
  }
}
