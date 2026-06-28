/**
 * EYE TRACKING & ATTENTION ANALYSIS SYSTEM
 * Smart Classroom AI v3.0
 * 
 * Architecture Overview:
 * =====================
 * 
 * 1. DETECTION LAYER (DetectionService.js)
 *    - Face detection using face-api.js SSD MobileNet v1
 *    - Landmark extraction (68-point facial landmarks)
 *    - Raw data export: expressions, EAR, head pose, gaze position
 *    - Confidence filtering (0.6 threshold)
 * 
 * 2. EYE TRACKING LAYER (EyeTrackingService.js)
 *    - Accurate EAR calculation using Euclidean distance
 *    - Blink detection with cooldown protection
 *    - Eye closure duration tracking
 *    - Gaze stability analysis (variance-based)
 *    - Focus state classification (focused/distracted/sleeping)
 *    - Adaptive calibration for different lighting conditions
 * 
 * 3. BEHAVIOR ANALYSIS LAYER (AIEngine.js)
 *    - Integration of eye tracking with facial expressions
 *    - Advanced sleep detection using EyeTrackingService data
 *    - Advanced focus detection using eye stability
 *    - Exponential smoothing (dual-layer: rolling buffer + smoothing factor)
 *    - Alert debouncing (2000ms minimum between duplicate alerts)
 * 
 * 4. UI LAYER (App.jsx)
 *    - Real-time metrics display
 *    - Attention status updates
 *    - Focus/distracted/sleeping state visualization
 *    - Historical data tracking
 *    - PDF report generation
 * 
 * =====================
 * KEY METRICS
 * =====================
 * 
 * 1. EAR (Eye Aspect Ratio)
 *    Formula: (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)
 *    - p1, p4: Eye corners (outer)
 *    - p2, p3, p5, p6: Eye vertical points
 *    - Range: 0.0 - 0.5
 *    - Thresholds:
 *      > 0.25: Eyes fully open
 *      0.20-0.25: Slight closure
 *      0.15-0.20: Moderate closure (warning)
 *      0.12-0.15: Significant closure (drowsy)
 *      < 0.12: Eyes nearly closed (sleep alert)
 * 
 * 2. Blink Detection
 *    - Triggered when smoothedEAR < 0.18
 *    - Cooldown: 100ms (prevents false duplicate blinks)
 *    - Duration: Frames until EAR > 0.18 again
 *    - Normal blink: 3-5 frames (~100-150ms at 30fps)
 *    - Slow blink: >10 frames (drowsiness indicator)
 * 
 * 3. Gaze Stability (0-100)
 *    - Calculated from 10-frame gaze history
 *    - Based on variance of gaze position
 *    - Formula: 100 - (stdDev * 5)
 *    - High stability (>80): Student focused on area
 *    - Low stability (<40): Rapidly moving gaze
 * 
 * 4. Focus State Classification
 *    - focused: EAR>0.25, gaze onScreen, stable head
 *    - distracted: EAR>0.20, gaze offScreen or unstable
 *    - sleeping: EAR<0.12, closed eyes, no gaze
 * 
 * 5. Focus Score (0-100)
 *    Calculation:
 *    - Base: 80
 *    - Gaze on-screen: +30
 *    - Head centered: +25
 *    - EAR < 0.30: -30
 *    - Gaze off-screen: -25
 *    - Head turned >25°: -15
 *    - Gaze stability >80: +10
 *    Final: Max(0, Min(100, score))
 * 
 * =====================
 * INITIALIZATION
 * =====================
 * 
 * In App.jsx useEffect:
 * 
 *   eyeTrackingRef.current = new EyeTrackingService();
 * 
 * In startCamera():
 * 
 *   eyeTrackingRef.current = new EyeTrackingService();
 * 
 * =====================
 * FRAME PROCESSING
 * =====================
 * 
 * In detectFaces() loop:
 * 
 *   const eyeData = eyeTrackingRef.current.processFrame(
 *     landmarks,
 *     gazeTracking,
 *     headPose
 *   );
 * 
 *   Returns:
 *   {
 *     ear: {
 *       leftEAR: 0.35,
 *       rightEAR: 0.34,
 *       avgEAR: 0.345,
 *       smoothedEAR: 0.338
 *     },
 *     blink: {
 *       blinked: false,
 *       duration: 0
 *     },
 *     gazeStability: 85.3,
 *     focusAnalysis: {
 *       state: "focused",
 *       focusScore: 82,
 *       gazeStability: 85
 *     },
 *     blinkRate: 18.5,      // per minute
 *     averageBinkDuration: 4.2  // frames
 *   }
 * 
 * =====================
 * THRESHOLDS & CALIBRATION
 * =====================
 * 
 * Default Thresholds (EyeTrackingService):
 * - blinkThreshold: 0.18
 * - blinkCooldown: 100ms
 * - gazeStabilityThreshold: 8.0
 * 
 * Calibration (Adaptive):
 * - earOpen: 0.35 (default, can be increased in bright light)
 * - earClosed: 0.1 (default, can be lowered in bright light)
 * - Adjust via calibrate(currentEAR, state) method
 * 
 * AI Engine Thresholds:
 * - Drowsiness alert: sleepScore > 75
 * - High stress: stressScore > 70
 * - Confusion alert: confusionScore > 65
 * - Focus lost: focusScore < 30
 * 
 * =====================
 * PERFORMANCE OPTIMIZATION
 * =====================
 * 
 * Memory Usage:
 * - EAR history: 30 frames max
 * - Gaze history: 10 frames max
 * - Blink events: 100 most recent
 * - AI event log: 1000 most recent
 * - Score history: 300 frames (5 min @ 1fps)
 * 
 * CPU Usage:
 * - Face detection: ~15-20ms per frame (face-api.js)
 * - Eye tracking: ~2-3ms per frame
 * - AI analysis: ~1-2ms per frame
 * - Total: ~20-30ms per frame (30fps capable)
 * 
 * =====================
 * TROUBLESHOOTING
 * =====================
 * 
 * Issue: High sleep score in bright light
 * Solution: Calibrate earOpen to higher value
 *   eyeTrackingRef.current.calibration.earOpen = 0.40;
 * 
 * Issue: Flickering focus scores
 * Solution: Increase smoothing factor in AIEngine
 *   aiEngineRef.current.smoothingFactors.focus = 0.90;
 * 
 * Issue: Too many blink detections
 * Solution: Increase blink threshold
 *   eyeTrackingRef.current.blinkThreshold = 0.20;
 * 
 * Issue: Gaze instability despite stable head
 * Solution: Increase max gaze history
 *   eyeTrackingRef.current.maxGazeHistory = 15;
 * 
 * =====================
 * INTEGRATION WITH AIEngine
 * =====================
 * 
 * For advanced sleep detection:
 *   const sleepScore = aiEngine.calculateAdvancedSleep(eyeData);
 * 
 * For advanced focus detection:
 *   const focusScore = aiEngine.calculateAdvancedFocus(
 *     eyeData,
 *     gazeTracking,
 *     headPose
 *   );
 * 
 * =====================
 * API REFERENCE
 * =====================
 * 
 * EyeTrackingService Methods:
 * 
 * processFrame(landmarks, gazeTracking, headPose)
 *   - Main frame processing function
 *   - Returns complete eye analysis object
 * 
 * getBlinkRate(windowSeconds = 60)
 *   - Returns blinks per minute in given window
 * 
 * getAverageBinkDuration()
 *   - Returns average blink duration in frames
 * 
 * getEyeStateSummary()
 *   - Returns percentages: focused, distracted, sleeping
 * 
 * calibrate(currentEAR, state)
 *   - Adjust thresholds for lighting conditions
 *   - state: "open" or "closed"
 * 
 * resetSession()
 *   - Clear all historical data
 */
