/**
 * SLEEP DETECTION FEATURE - Backend Implementation
 * 
 * === OVERVIEW ===
 * Advanced sleep detection that monitors continuous eye closure over 10 seconds
 * Replaces the basic EAR threshold-based detection with temporal tracking
 * 
 * === RULES ===
 * 1. Eye closure detected when: EAR (Eye Aspect Ratio) < 0.12
 * 2. Sleep triggered when: Eyes are closed for >= 10 consecutive seconds
 * 3. Sleep ends when: Eyes open (EAR >= 0.12)
 * 4. Blinks are ignored: Short blinks don't trigger false sleep detection
 * 
 * === FILE STRUCTURE ===
 * 
 * NEW FILE CREATED:
 * - src/services/SleepDetectionService.js
 *   Complete sleep detection backend with:
 *   - Eye closure tracking (frames + time)
 *   - Sleep session management
 *   - Sleep event history (last 100 events)
 *   - Statistical analysis
 *   - Frame rate estimation for accurate timing
 * 
 * UPDATED FILES:
 * - src/App.jsx
 *   Added:
 *   - Import: SleepDetectionService
 *   - Ref: sleepDetectionRef
 *   - Initialization in useEffect and startCamera
 *   - Integration in detectFaces function
 * 
 * === HOW IT WORKS ===
 * 
 * 1. FRAME PROCESSING (60 fps):
 *    Every frame: sleepDetectionRef.current.processFrame(eyeData)
 *    Tracks: EAR, eye closure duration, blink status
 * 
 * 2. CONTINUOUS EYE CLOSURE DETECTION:
 *    - If EAR < 0.12 for first time: Start eye closure timer
 *    - While EAR < 0.12: Count frames and calculate elapsed seconds
 *    - If closed > 10 seconds: Trigger SLEEP_DETECTED event
 * 
 * 3. SLEEP SESSION MANAGEMENT:
 *    - Create session when sleep detected
 *    - Track: duration, interruptions, severity
 *    - Update: real-time duration while sleeping
 *    - End session when eyes open
 * 
 * 4. METRICS & LOGGING:
 *    - Total sleep time (sum of all naps)
 *    - Sleep count (number of sleep events)
 *    - Average nap duration
 *    - Shortest/longest nap
 *    - Sleep interruptions (eyes brief reopening)
 * 
 * === API USAGE ===
 * 
 * Initialize in startup:
 *   sleepDetectionRef.current = new SleepDetectionService();
 * 
 * Process each frame (in detectFaces):
 *   const sleepData = sleepDetectionRef.current.processFrame({
 *     smoothedEAR: ear.smoothedEAR,
 *     isBlinking: eyeData?.isBlinking
 *   });
 * 
 * Check if sleep detected (crossed 10s threshold):
 *   if (sleepData.sleepDetected) {
 *     // Alert user, log event, etc.
 *   }
 * 
 * Check if currently sleeping:
 *   if (sleepData.isSleeping) {
 *     // Show ongoing sleep indicator
 *   }
 * 
 * Get current sleep status:
 *   const status = sleepDetectionRef.current.getSleepStatus();
 *   console.log(status.isSleeping, status.totalSleepTime, status.sleepCount);
 * 
 * Get detailed statistics:
 *   const stats = sleepDetectionRef.current.getSleepStatistics();
 *   // Returns: totalSleepTime, sleepCount, averageSleepDuration, 
 *   // shortestNap, longestNap, sleepInterruptions, frameRate, etc.
 * 
 * Get recent sleep events:
 *   const events = sleepDetectionRef.current.getRecentSleepEvents(5);
 *   // Returns last 5 sleep events with full details
 * 
 * === TIMING PARAMETERS ===
 * 
 * Eye Closure Threshold: EAR < 0.12
 * Sleep Detection Trigger: >= 10 seconds continuous eye closure
 * Blink Cooldown: Blinks ignored automatically
 * Frame Rate: ~30 FPS (auto-estimated)
 * Severity Levels:
 *   - Alert: 10-20 seconds
 *   - Warning: 20-30 seconds
 *   - Critical: 30+ seconds
 * 
 * === EXAMPLE OUTPUT ===
 * 
 * Console logs:
 *   [SLEEP-DETECTION] Eyes closed detected
 *   [SLEEP-DETECTION] Eyes opened after 8.5s closure
 *   [SLEEP-DETECTION] 🛌 SLEEP DETECTED! Eyes closed for 10+ seconds
 *   [SLEEP-DETECTION] Sleep session started: sleep_1780033018598_gu5zms1yj
 *   [SLEEP-DETECTION] Sleep session ended: sleep_1780033018598_gu5zms1yj (15.3s)
 * 
 * Sleep Statistics:
 *   {
 *     isSleeping: true,
 *     currentSleepDuration: 23.45,
 *     totalSleepTime: 38.12,
 *     sleepCount: 3,
 *     averageSleepDuration: 12.71,
 *     lastSleepTime: 1780033018598
 *   }
 * 
 * Sleep Events (Recent):
 *   [
 *     {
 *       id: "sleep_1780033018598_abc123",
 *       startTime: 1780033018598,
 *       endTime: 1780033035812,
 *       duration: 17.214,
 *       severity: "warning",
 *       interruptions: 0
 *     },
 *     ...
 *   ]
 * 
 * === INTEGRATION WITH UI ===
 * 
 * The App.jsx now:
 * 1. Calls sleepDetectionRef.current.processFrame() every frame
 * 2. Increments sleepCount when sleepData.sleepDetected is true
 * 3. Logs sleep events to BehaviorEventLogger
 * 4. Displays sleep metrics in real-time
 * 
 * === TESTING ===
 * 
 * To test sleep detection:
 * 1. Start the app: npm start
 * 2. Allow camera access
 * 3. Close your eyes for 10+ seconds
 * 4. Watch for: sleepCount increment, console logs, visual indicators
 * 5. Open eyes to end sleep session
 * 
 * === FUTURE ENHANCEMENTS ===
 * 
 * - Drowsiness levels (stages before full sleep)
 * - Rapid eye movement detection (REM sleep simulation)
 * - Sleep quality scoring
 * - Adaptive thresholds based on student profile
 * - Sleep pattern analysis
 * - Alert notifications (sound, notification, etc.)
 * - Integration with report generation
 */

export {};
