/**
 * Adapts MediaPipe FaceLandmarker's 478-point mesh to the same accessor
 * shape that HeadPoseService, EyeTrackingService, and services.js'
 * DetectionService already consume (face-api.js's FaceLandmarks68 API:
 * getLeftEye/getRightEye/getNose/getJawOutline/getMouth, all returning
 * {x,y} points in video-pixel space). This keeps every downstream
 * consumer unchanged while swapping the underlying detector.
 *
 * Index choices follow MediaPipe's own anatomical eye naming (right eye =
 * subject's right eye, same convention dlib/face-api use), so EAR, gaze,
 * and head-pose math behave the same way they did with the old detector.
 */

// 6-point eye loops: [outer corner, upper-outer, upper-inner, inner corner, lower-inner, lower-outer]
// matches the dlib 36-41 / 42-47 ordering EyeTrackingService.earForEye() expects.
const RIGHT_EYE_IDX = [33, 160, 158, 133, 153, 144];
const LEFT_EYE_IDX = [362, 385, 387, 263, 373, 380];

const NOSE_BRIDGE_IDX = 168; // between the eyebrows — dlib nose[0] equivalent
const NOSE_TIP_IDX = 1; // dlib nose[3] equivalent

const JAW_LEFT_IDX = 234; // subject's right cheek (screen-left, unmirrored) — dlib jaw[0]
const JAW_CHIN_IDX = 152; // dlib jaw[8]
const JAW_RIGHT_IDX = 454; // subject's left cheek (screen-right) — dlib jaw[16]

const MOUTH_LEFT_IDX = 61; // dlib mouth[0]
const MOUTH_RIGHT_IDX = 291; // dlib mouth[6]

function toPixel(point, videoWidth, videoHeight) {
  return { x: point.x * videoWidth, y: point.y * videoHeight };
}

/**
 * Wraps a raw MediaPipe `faceLandmarks[i]` array (478 normalized points)
 * into an object exposing the face-api-style accessors used elsewhere.
 */
export function wrapFaceLandmarks(rawLandmarks, videoWidth, videoHeight) {
  const px = (idx) => toPixel(rawLandmarks[idx], videoWidth, videoHeight);

  const rightEye = RIGHT_EYE_IDX.map(px);
  const leftEye = LEFT_EYE_IDX.map(px);
  const noseBase = px(NOSE_BRIDGE_IDX);
  const noseTip = px(NOSE_TIP_IDX);
  const jawLeft = px(JAW_LEFT_IDX);
  const jawChin = px(JAW_CHIN_IDX);
  const jawRight = px(JAW_RIGHT_IDX);
  const mouthLeft = px(MOUTH_LEFT_IDX);
  const mouthRight = px(MOUTH_RIGHT_IDX);

  // Only indices [0], [3] (nose), [0],[8],[16] (jaw) and [0],[6] (mouth) are
  // ever read by HeadPoseService/EyeTrackingService/services.js — fill the
  // rest defensively with interpolated/duplicate points so the array never
  // contains `undefined` if something iterates it.
  const nose = [noseBase, noseBase, noseBase, noseTip, noseTip, noseTip, noseTip, noseTip, noseTip];

  const jaw = new Array(17).fill(jawChin);
  jaw[0] = jawLeft;
  jaw[8] = jawChin;
  jaw[16] = jawRight;

  const mouth = new Array(20).fill(mouthLeft);
  mouth[0] = mouthLeft;
  mouth[6] = mouthRight;

  const positions = rawLandmarks.map((p) => toPixel(p, videoWidth, videoHeight));

  return {
    getLeftEye: () => leftEye,
    getRightEye: () => rightEye,
    getNose: () => nose,
    getJawOutline: () => jaw,
    getMouth: () => mouth,
    positions,
  };
}

/**
 * Pixel-space bounding box for a face, derived from its full landmark set.
 * Used in place of face-api's detection.box (for the "multiple persons"
 * box draw and for cropping a region to feed the expression classifier).
 */
export function boundingBoxFromLandmarks(rawLandmarks, videoWidth, videoHeight, padding = 0.25) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const p of rawLandmarks) {
    const x = p.x * videoWidth;
    const y = p.y * videoHeight;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const padX = width * padding;
  const padY = height * padding;

  const x = Math.max(0, minX - padX);
  const y = Math.max(0, minY - padY);
  const right = Math.min(videoWidth, maxX + padX);
  const bottom = Math.min(videoHeight, maxY + padY);

  return { x, y, width: right - x, height: bottom - y };
}
