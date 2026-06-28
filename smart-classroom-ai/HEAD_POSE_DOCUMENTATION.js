/**
 * HEAD POSE ESTIMATION SERVICE - DOCUMENTATION
 * Smart Classroom AI v3.0
 * 
 * =====================
 * OVERVIEW
 * =====================
 * 
 * HeadPoseService provides stable, smoothed head pose estimation with:
 * - Yaw detection (left/right rotation)
 * - Pitch detection (up/down rotation)
 * - Roll detection (head tilt)
 * - Directional classification (left, right, up, down, center)
 * - Tilt detection (tilt-left, tilt-right, none)
 * - Movement detection with cooldown
 * - Attention and confusion analysis
 * 
 * =====================
 * ANGLES EXPLAINED
 * =====================
 * 
 * 1. YAW (Left/Right Rotation)
 *    Range: -35 to +35 degrees
 *    Calculation: Nose position relative to face center
 *    Thresholds:
 *    - Left: yaw < -15°
 *    - Right: yaw > +15°
 *    - Center: -15° to +15°
 * 
 * 2. PITCH (Up/Down Rotation)
 *    Range: -40 to +40 degrees
 *    Calculation: Nose height relative to eyes and chin
 *    Thresholds:
 *    - Up: pitch < -12°
 *    - Down: pitch > +12°
 *    - Center: -12° to +12°
 * 
 * 3. ROLL (Head Tilt)
 *    Range: -30 to +30 degrees
 *    Calculation: Eye-to-mouth angle alignment
 *    Thresholds:
 *    - Tilt Left: roll < -8°
 *    - Tilt Right: roll > +8°
 *    - None: -8° to +8°
 * 
 * =====================
 * SMOOTHING & STABILIZATION
 * =====================
 * 
 * Smoothing Pipeline:
 * 1. Raw Pose Calculation: YAW, PITCH, ROLL from landmarks
 * 2. Rolling Buffer: Store last 15 frames
 * 3. Average Calculation: Mean of buffer for stability
 * 4. Exponential Smoothing: Apply smoothing factor (0.8)
 * 5. State History: Track direction/tilt for 8 frames
 * 6. State Validation: Only update if stable for 8 frames
 * 
 * Result: Jitter-free, stable pose updates
 * 
 * =====================
 * METRICS & STATISTICS
 * =====================
 * 
 * getPoseMetrics() returns:
 * {
 *   frameCount: Total frames processed,
 *   lookingLeft: % of time,
 *   lookingRight: % of time,
 *   lookingUp: % of time,
 *   lookingDown: % of time,
 *   lookingCenter: % of time,
 *   tiltedLeft: % of time,
 *   tiltedRight: % of time,
 *   currentPose: Current detailed pose object
 * }
 * 
 * =====================
 * INTEGRATION WITH FOCUS
 * =====================
 * 
 * calculateFocusWithHeadPose() factors:
 * - Head direction (center +20, left/right -25, up/down -15)
 * - Head tilt (none +10, tilt -15)
 * - Yaw magnitude (>30° -15, >15° -8)
 * - Pitch magnitude (>30° -10)
 * - Gaze on-screen (-20 if off)
 * 
 * Focus Score Range: 0-100
 * High Focus (70+): Head centered, stable, gaze on-screen
 * Moderate (40-70): Minor head movement, gaze mostly on-screen
 * Low (<40): Head turned away, gaze off-screen, tilt detected
 * 
 * =====================
 * INTEGRATION WITH CONFUSION
 * =====================
 * 
 * calculateConfusionWithHeadPose() factors:
 * - Surprise expression (+50%)
 * - Looking up/down (+25, +15)
 * - Head tilt (+12)
 * - Large roll angle >15° (+20)
 * - Distracted eye state (+15)
 * - Contradicting: focused state + high neutral (-10)
 * 
 * Confusion Score Range: 0-100
 * High Confusion (65+): Surprise expression + unusual head pose
 * Moderate (30-65): Some head movement, slight confusion signals
 * Low (<30): Relaxed head pose, clear expressions
 * 
 * =====================
 * CALIBRATION
 * =====================
 * 
 * Face Size Adaptation:
 * - Automatically calibrates to face width/height
 * - Adjusts ratios for different distances from camera
 * - Improves accuracy for varying camera angles
 * 
 * Usage:
 * const landmarks = detections[0].landmarks;
 * headPoseRef.current.calibrateFromLandmarks(landmarks);
 * 
 * This runs automatically on first frame and periodically
 * 
 * =====================
 * STABILITY SCORE
 * =====================
 * 
 * getStabilityScore() returns 0-100:
 * - Calculates variance of YAW, PITCH, ROLL
 * - Lower variance = higher stability
 * - Formula: 100 - (totalVariance * 10)
 * 
 * Usage:
 * const stability = headPoseRef.current.getStabilityScore();
 * if (stability > 80) {
 *   // Head pose is very stable, reliable for analysis
 * }
 * 
 * =====================
 * MOVEMENT DETECTION
 * =====================
 * 
 * detectMovement() returns true when:
 * - Yaw changes > 8° OR Pitch changes > 8°
 * - Last movement was > 100ms ago (cooldown)
 * - Detects sudden head jerks
 * 
 * Usage:
 * const movedHead = headPoseRef.current.detectMovement();
 * if (movedHead) {
 *   // Student made significant head movement
 * }
 * 
 * =====================
 * API REFERENCE
 * =====================
 * 
 * processFrame(landmarks)
 *   Main processing function, call once per frame
 *   Returns: { yaw, pitch, roll, smoothedYaw, smoothedPitch, smoothedRoll, direction, tilt, timestamp }
 * 
 * getPoseMetrics()
 *   Get aggregated statistics
 *   Returns: Object with percentages and current pose
 * 
 * analyzePoseAttention()
 *   Get attention score based on head pose
 *   Returns: 0-100 attention score
 * 
 * analyzePoseConfusion()
 *   Get confusion score based on head pose
 *   Returns: 0-100 confusion score
 * 
 * getStabilityScore()
 *   Get head pose stability (variance-based)
 *   Returns: 0-100 stability score
 * 
 * calibrateFromLandmarks(landmarks)
 *   Adjust calibration for face size
 *   Call periodically: headPoseRef.current.calibrateFromLandmarks(landmarks);
 * 
 * detectMovement()
 *   Detect significant head movements
 *   Returns: true if significant movement detected
 * 
 * resetSession()
 *   Clear all historical data
 * 
 * =====================
 * CONFIGURATION
 * =====================
 * 
 * Smoothing Factor (0-1, default 0.8):
 * headPoseRef.current.smoothingFactor = 0.85;
 * Higher = more smoothing, slower response
 * Lower = less smoothing, more jitter
 * 
 * Stabilization Frames (default 8):
 * headPoseRef.current.stabilizationFrames = 10;
 * Number of consistent frames before updating state
 * 
 * History Size (default 15):
 * headPoseRef.current.historySize = 20;
 * Rolling buffer size for averaging
 * 
 * Angle Thresholds (in degrees):
 * headPoseRef.current.thresholds = {
 *   yawLeft: -15,      // Looking left threshold
 *   yawRight: 15,      // Looking right threshold
 *   pitchUp: -12,      // Looking up threshold
 *   pitchDown: 12,     // Looking down threshold
 *   rollLeft: -8,      // Tilt left threshold
 *   rollRight: 8       // Tilt right threshold
 * };
 * 
 * Movement Threshold (degrees, default 8):
 * headPoseRef.current.movementThreshold = 10;
 * 
 * Movement Cooldown (ms, default 100):
 * headPoseRef.current.movementCooldown = 150;
 * 
 * =====================
 * PERFORMANCE NOTES
 * =====================
 * 
 * - Per-frame overhead: ~1-2ms
 * - Memory usage: ~50KB per session
 * - Optimized for 720p webcam
 * - No external dependencies required
 * - Uses only face-api.js landmarks
 * 
 * =====================
 * INTEGRATION EXAMPLE
 * =====================
 * 
 * In detectFaces() loop:
 * 
 *   const headPoseData = headPoseRef.current.processFrame(landmarks);
 *   
 *   // Use head pose data
 *   if (headPoseData.direction === 'left') {
 *     console.log('Student looking left');
 *   }
 *   
 *   // Get focus score with head pose
 *   const focusScore = aiEngineRef.current.calculateFocusWithHeadPose(
 *     headPoseData,
 *     eyeData,
 *     gazeTracking
 *   );
 *   
 *   // Get confusion score with head pose
 *   const confusionScore = aiEngineRef.current.calculateConfusionWithHeadPose(
 *     headPoseData,
 *     expressions,
 *     eyeData
 *   );
 *   
 *   // Check stability
 *   const stability = headPoseRef.current.getStabilityScore();
 *   if (stability > 75) {
 *     // Head pose is stable, can use for precise analysis
 *   }
 * 
 * =====================
 * TROUBLESHOOTING
 * =====================
 * 
 * Issue: Jittery head pose
 * Solution: Increase smoothingFactor
 *   headPoseRef.current.smoothingFactor = 0.90;
 * 
 * Issue: Slow response to head movements
 * Solution: Decrease smoothingFactor or historySize
 *   headPoseRef.current.smoothingFactor = 0.70;
 *   headPoseRef.current.historySize = 10;
 * 
 * Issue: Incorrect direction detection
 * Solution: Adjust thresholds for different lighting
 *   headPoseRef.current.thresholds.yawLeft = -20;
 *   headPoseRef.current.thresholds.yawRight = 20;
 * 
 * Issue: False "movement" detection
 * Solution: Increase movementCooldown or movementThreshold
 *   headPoseRef.current.movementCooldown = 200;
 *   headPoseRef.current.movementThreshold = 12;
 */
