/**
 * Detection Service - Face Detection & Landmark Extraction
 * Optimized for 720p webcam, low confidence filtering
 */

export class DetectionService {
  constructor() {
    this.frameCount = 0;
    this.lastDetections = [];
    this.confidenceThreshold = 0.6;
  }

  extractDetectionData(detections, videoWidth, videoHeight) {
    if (!detections || detections.length === 0) {
      return {
        isFaceDetected: false,
        faceCount: 0,
        timestamp: Date.now(),
      };
    }

    this.frameCount++;
    const filtered = detections.filter(d => d.detection.score >= this.confidenceThreshold);

    if (filtered.length === 0) {
      return {
        isFaceDetected: false,
        faceCount: 0,
        timestamp: Date.now(),
      };
    }

    this.lastDetections = filtered;

    const primaryDetection = filtered[0];
    const expressions = primaryDetection.expressions;
    const landmarks = primaryDetection.landmarks;

    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();
    const leftEAR = this.calculateEAR(leftEye);
    const rightEAR = this.calculateEAR(rightEye);
    const avgEAR = (leftEAR + rightEAR) / 2;

    const headPose = this.estimateHeadPose(landmarks);
    const gazeTracking = this.trackEyeGaze(landmarks, videoWidth, videoHeight);

    return {
      isFaceDetected: true,
      faceCount: detections.length,
      frameCount: this.frameCount,
      timestamp: Date.now(),
      expressions: {
        angry: expressions.angry,
        sad: expressions.sad,
        fearful: expressions.fearful,
        surprised: expressions.surprised,
        happy: expressions.happy,
        neutral: expressions.neutral,
        disgusted: expressions.disgusted,
      },
      eyeAspectRatio: avgEAR,
      leftEAR,
      rightEAR,
      headPose: {
        horizontalAngle: headPose.horizontalAngle,
        verticalAngle: headPose.verticalAngle,
        direction: headPose.direction,
        neckMovement: headPose.neckMovement,
      },
      gazeTracking: {
        x: gazeTracking.x,
        y: gazeTracking.y,
        percentX: gazeTracking.percentX,
        percentY: gazeTracking.percentY,
        onScreen: gazeTracking.onScreen,
        direction: gazeTracking.direction,
      },
      faceDetection: {
        score: primaryDetection.detection.score,
        box: primaryDetection.detection.box,
      },
    };
  }

  calculateEAR(eye) {
    const vertical1 = Math.hypot(
      eye[1].x - eye[5].x,
      eye[1].y - eye[5].y
    );

    const vertical2 = Math.hypot(
      eye[2].x - eye[4].x,
      eye[2].y - eye[4].y
    );

    const horizontal = Math.hypot(
      eye[0].x - eye[3].x,
      eye[0].y - eye[3].y
    );

    return (vertical1 + vertical2) / (2 * horizontal);
  }

  estimateHeadPose(landmarks) {
    const nose = landmarks.getNose();
    const jaw = landmarks.getJawOutline();
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const noseX = nose[3].x;
    const noseY = nose[3].y;

    const leftJaw = jaw[0];
    const rightJaw = jaw[16];
    const chinJaw = jaw[8];

    const jawWidth = rightJaw.x - leftJaw.x;
    const noseOffset = noseX - ((leftJaw.x + rightJaw.x) / 2);
    const horizontalAngle = (noseOffset / jawWidth) * 45;

    const jawHeight = chinJaw.y - ((leftJaw.y + rightJaw.y) / 2);
    const verticalAngle = (noseY - ((leftEye[2].y + rightEye[2].y) / 2)) / jawHeight * 45;

    return {
      horizontalAngle: Math.round(horizontalAngle),
      verticalAngle: Math.round(verticalAngle),
      direction: this.getHeadDirection(horizontalAngle, verticalAngle),
      neckMovement: this.detectNeckMovement(horizontalAngle, verticalAngle),
    };
  }

  getHeadDirection(horizontalAngle, verticalAngle) {
    if (horizontalAngle < -20) return "Left";
    if (horizontalAngle > 20) return "Right";
    if (verticalAngle < -15) return "Up";
    if (verticalAngle > 15) return "Down";
    return "Center";
  }

  detectNeckMovement(horizontalAngle, verticalAngle) {
    const magnitude = Math.sqrt(
      horizontalAngle * horizontalAngle + verticalAngle * verticalAngle
    );
    return magnitude > 30 ? "Significant" : "Normal";
  }

  trackEyeGaze(landmarks, videoWidth, videoHeight) {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const leftEyeCenter = {
      x: (leftEye[0].x + leftEye[3].x) / 2,
      y: (leftEye[1].y + leftEye[4].y) / 2,
    };

    const rightEyeCenter = {
      x: (rightEye[0].x + rightEye[3].x) / 2,
      y: (rightEye[1].y + rightEye[4].y) / 2,
    };

    const gazeX = (leftEyeCenter.x + rightEyeCenter.x) / 2;
    const gazeY = (leftEyeCenter.y + rightEyeCenter.y) / 2;

    const gazePercentX = (gazeX / videoWidth) * 100;
    const gazePercentY = (gazeY / videoHeight) * 100;

    const onScreen =
      gazePercentX > 10 &&
      gazePercentX < 90 &&
      gazePercentY > 10 &&
      gazePercentY < 90;

    return {
      x: Math.round(gazeX),
      y: Math.round(gazeY),
      percentX: Math.round(gazePercentX),
      percentY: Math.round(gazePercentY),
      onScreen,
      direction: this.getGazeDirection(gazePercentX, gazePercentY),
    };
  }

  getGazeDirection(gazePercentX, gazePercentY) {
    if (gazePercentX < 30 && gazePercentY < 30) return "Top-Left";
    if (gazePercentX > 70 && gazePercentY < 30) return "Top-Right";
    if (gazePercentX < 30 && gazePercentY > 70) return "Bottom-Left";
    if (gazePercentX > 70 && gazePercentY > 70) return "Bottom-Right";
    if (gazePercentX < 30) return "Left";
    if (gazePercentX > 70) return "Right";
    if (gazePercentY < 30) return "Up";
    if (gazePercentY > 70) return "Down";
    return "Center";
  }

  getLastDetectionData() {
    return this.lastDetections;
  }

  getStats() {
    return {
      frameCount: this.frameCount,
      lastDetectionCount: this.lastDetections.length,
      timestamp: Date.now(),
    };
  }

  reset() {
    this.frameCount = 0;
    this.lastDetections = [];
  }
}
