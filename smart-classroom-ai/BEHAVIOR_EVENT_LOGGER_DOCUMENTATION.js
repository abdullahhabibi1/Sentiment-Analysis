/**
 * BEHAVIOR EVENT LOGGER - COMPREHENSIVE DOCUMENTATION
 * Smart Classroom AI v3.0
 * 
 * =====================
 * OVERVIEW
 * =====================
 * 
 * BehaviorEventLogger provides centralized event logging for all behavior detection events:
 * - Focus lost events
 * - Sleep/drowsiness detection
 * - Stress spike detection
 * - Confusion spike detection
 * - Multiple persons detection
 * 
 * Features:
 * - In-memory event buffering
 * - Automatic event deduplication (1-second threshold)
 * - Session metrics tracking
 * - Confidence-weighted averaging
 * - Export to JSON and CSV formats
 * - Integration with IndexedDB persistence
 * 
 * =====================
 * ARCHITECTURE
 * =====================
 * 
 * Event Flow:
 * 1. Detection Service detects behavior → calls logger.logXXX()
 * 2. Logger adds event with deduplication check
 * 3. Event stored in-memory with session metrics updated
 * 4. Periodically flushed to buffer when threshold reached (50 events)
 * 5. App.jsx saves buffer to IndexedDB every 10 seconds
 * 6. On session end, remaining events saved and session summary created
 * 
 * =====================
 * EVENT TYPES
 * =====================
 * 
 * 1. FOCUS_LOST
 *    - Triggered: focusScore < 30
 *    - Data: {focusScore, confidence, gazeDirection, gazeOnScreen}
 *    - Severity: info/warning
 *    Example:
 *      logger.logFocusLost(25, 0.85, {direction: "left", onScreen: false})
 * 
 * 2. SLEEP_DETECTED
 *    - Triggered: ear.smoothedEAR < 0.12
 *    - Data: {sleepScore, ear, confidence}
 *    - Severity: critical/high
 *    Example:
 *      logger.logSleepDetected(85, {smoothedEAR: 0.09}, 0.9)
 * 
 * 3. STRESS_SPIKE
 *    - Triggered: anger > 0.5 OR fearful > 0.5
 *    - Data: {stressScore, anger, fear, sad, confidence}
 *    - Severity: high/warning
 *    Example:
 *      logger.logStressSpike(72, {angry: 0.65, fearful: 0.3}, 0.85)
 * 
 * 4. CONFUSION_SPIKE
 *    - Triggered: confusionScore > 50
 *    - Data: {confusionScore, surprise, neutral, headDirection, confidence}
 *    - Severity: warning/info
 *    Example:
 *      logger.logConfusionSpike(58, {surprised: 0.6}, {direction: "up"}, 0.85)
 * 
 * 5. MULTIPLE_PERSONS
 *    - Triggered: detections.length > 1
 *    - Data: {personCount, confidence}
 *    - Severity: warning
 *    Example:
 *      logger.logMultiplePersons(3, 0.95)
 * 
 * =====================
 * SEVERITY LEVELS
 * =====================
 * 
 * - CRITICAL: Immediate attention required (sleep > 75, focus < 20)
 * - HIGH: Important event (stress > 70, confusion > 65, sleep > 50)
 * - WARNING: Moderate concern (focus < 40)
 * - INFO: General information (all other events)
 * 
 * =====================
 * API REFERENCE
 * =====================
 * 
 * Constructor:
 *   new BehaviorEventLogger(sessionId)
 *   - sessionId: Optional. Auto-generated if not provided
 * 
 * Logging Methods:
 *   logFocusLost(focusScore, confidence, gazeTracking)
 *   logSleepDetected(sleepScore, earData, confidence)
 *   logStressSpike(stressScore, expressions, confidence)
 *   logConfusionSpike(confusionScore, expressions, headPose, confidence)
 *   logMultiplePersons(personCount, confidence)
 *   logCustomEvent(eventType, eventData, severity)
 * 
 * Query Methods:
 *   getSessionEvents(filter)
 *     - filter: {type, severity, startTime, endTime, limit}
 *     - Returns: Array of events matching criteria
 * 
 *   getEventsByType(eventType)
 *     - Returns: Array of events of specified type
 * 
 *   getEventsBySeverity(severity)
 *     - Returns: Array of events with specified severity
 * 
 *   getEventsInTimeRange(startTime, endTime)
 *     - Returns: Array of events within time range
 * 
 *   getSessionSummary()
 *     - Returns: {sessionId, duration, totalEvents, metrics, averageConfidence, ...}
 * 
 *   getEventTimeline()
 *     - Returns: Events grouped by minute
 * 
 *   getRecentEvents(limit)
 *     - Returns: Last N events (default 20)
 * 
 *   getEventStatistics()
 *     - Returns: {totalEvents, eventTypes, severityDistribution, averageConfidence}
 * 
 * Export Methods:
 *   exportSession()
 *     - Returns: Complete session data object
 * 
 *   exportAsJSON()
 *     - Returns: JSON string of session data
 * 
 *   exportAsCSV()
 *     - Returns: CSV string with headers
 * 
 *   flushBuffer()
 *     - Returns: Buffered events and clears buffer
 * 
 * Session Management:
 *   clearSession()
 *     - Clears all events and resets metrics
 * 
 *   endSession()
 *     - Marks session end time and flushes buffer
 * 
 * =====================
 * INTEGRATION EXAMPLE
 * =====================
 * 
 * In App.jsx:
 * 
 *   // Initialize logger
 *   behaviorEventLoggerRef.current = new BehaviorEventLogger();
 * 
 *   // Log events during detection
 *   if (focusScore < 30) {
 *     behaviorEventLoggerRef.current.logFocusLost(
 *       focusScore,
 *       0.85,
 *       gazeTracking
 *     );
 *   }
 * 
 *   // Periodic saving to database
 *   useEffect(() => {
 *     const saveInterval = setInterval(() => {
 *       const buffer = behaviorEventLoggerRef.current.flushBuffer();
 *       if (buffer.length > 0) {
 *         dbServiceRef.current.saveBehaviorEvents(buffer);
 *       }
 *     }, 10000);
 *     return () => clearInterval(saveInterval);
 *   }, []);
 * 
 *   // Save on session end
 *   const stopCamera = async () => {
 *     const buffer = behaviorEventLoggerRef.current.flushBuffer();
 *     await dbServiceRef.current.saveBehaviorEvents(buffer);
 *     const summary = behaviorEventLoggerRef.current.endSession();
 *     // Save summary...
 *   }
 * 
 * =====================
 * DATABASE INTEGRATION
 * =====================
 * 
 * DatabaseService Methods:
 * 
 *   saveBehaviorEvent(event)
 *     - Saves single event to IndexedDB
 * 
 *   saveBehaviorEvents(events)
 *     - Saves array of events in batch
 * 
 *   getSessionEvents(sessionId)
 *     - Retrieves all events for session
 * 
 *   getEventsByType(sessionId, eventType)
 *     - Retrieves events of specific type
 * 
 *   getEventsBySeverity(sessionId, severity)
 *     - Retrieves events of specific severity
 * 
 *   getEventsInTimeRange(sessionId, startTime, endTime)
 *     - Retrieves events within time range
 * 
 *   getAllBehaviorEvents(limit)
 *     - Retrieves recent events across all sessions
 * 
 *   clearSessionEvents(sessionId)
 *     - Deletes all events for session
 * 
 *   exportSessionEvents(sessionId)
 *     - Exports session data with events
 * 
 * =====================
 * EVENT DEDUPLICATION
 * =====================
 * 
 * To prevent spam logging:
 * - Same event type cannot be logged within 1 second
 * - Timestamp tracked per event type
 * - Helps reduce database load and noise
 * 
 * Threshold: 1000ms (configurable via eventDuplicateThreshold)
 * 
 * =====================
 * SESSION METRICS
 * =====================
 * 
 * Automatically tracked:
 * - focusLostCount: Total FOCUS_LOST events
 * - sleepDetectedCount: Total SLEEP_DETECTED events
 * - stressSpikCount: Total STRESS_SPIKE events
 * - confusionSpikeCount: Total CONFUSION_SPIKE events
 * - multiplePersonCount: Total MULTIPLE_PERSONS events
 * - totalEvents: Sum of all events
 * - averageConfidence: Mean confidence across all events
 * 
 * =====================
 * MEMORY MANAGEMENT
 * =====================
 * 
 * In-memory Storage:
 * - events array: Max 500 events (oldest removed when exceeded)
 * - eventBuffer: Max 50 events before flush (auto-flush on threshold)
 * - confidenceHistory: Max 100 values for averaging
 * - lastEventTime: Map of event types to last log time
 * 
 * Benefits:
 * - Fast queries on recent events
 * - Prevents unbounded memory growth
 * - Efficient batch database operations
 * 
 * =====================
 * PERFORMANCE
 * =====================
 * 
 * - Log operation: < 1ms
 * - Query operation: < 5ms
 * - Export operation: < 10ms
 * - Database save: Async, 50ms-200ms depending on DB speed
 * - Periodic save interval: 10 seconds (configurable)
 * 
 * =====================
 * TYPICAL USAGE FLOW
 * =====================
 * 
 * 1. Session Start:
 *    logger = new BehaviorEventLogger()
 * 
 * 2. During Detection:
 *    if (focus < 30) logger.logFocusLost(...)
 *    if (sleep > threshold) logger.logSleepDetected(...)
 *    etc.
 * 
 * 3. Periodic Save (10s):
 *    buffer = logger.flushBuffer()
 *    db.saveBehaviorEvents(buffer)
 * 
 * 4. Session End:
 *    buffer = logger.flushBuffer()
 *    db.saveBehaviorEvents(buffer)
 *    summary = logger.endSession()
 *    db.saveSession({sessionId, summary, ...})
 * 
 * 5. Analysis:
 *    events = db.getSessionEvents(sessionId)
 *    summary = logger.getSessionSummary()
 *    export = logger.exportAsJSON()
 * 
 * =====================
 * CONFIGURATION
 * =====================
 * 
 * Adjustable Properties:
 * 
 *   logger.maxEventsInMemory = 500
 *     - Adjust memory usage vs query speed tradeoff
 * 
 *   logger.bufferFlushThreshold = 50
 *     - Control batch save frequency
 * 
 *   logger.eventDuplicateThreshold = 1000
 *     - Control deduplication window (ms)
 * 
 *   logger.maxConfidenceHistory = 100
 *     - Control confidence averaging window
 * 
 * =====================
 * TROUBLESHOOTING
 * =====================
 * 
 * Issue: Too many events logged
 * Solution: Increase eventDuplicateThreshold
 *   logger.eventDuplicateThreshold = 2000;
 * 
 * Issue: Memory usage too high
 * Solution: Decrease maxEventsInMemory
 *   logger.maxEventsInMemory = 300;
 * 
 * Issue: Events not being saved to DB
 * Solution: Check that App.jsx periodic save interval is running
 *   Check console for errors in saveEventsInterval
 * 
 * Issue: Export file too large
 * Solution: Use getSessionEvents(filter) to limit events
 *   export events with severity >= 'warning'
 * 
 * =====================
 * BEST PRACTICES
 * =====================
 * 
 * 1. Log with appropriate confidence scores
 *    - Reflect detection algorithm accuracy
 *    - Range: 0.0 to 1.0
 * 
 * 2. Use custom events for domain-specific behaviors
 *    logger.logCustomEvent('HAND_RAISED', {studentId}, 'info')
 * 
 * 3. Export sessions periodically for analysis
 *    json = logger.exportAsJSON()
 *    // Send to backend for analysis
 * 
 * 4. Monitor event statistics for anomalies
 *    stats = logger.getEventStatistics()
 *    if (stats.totalEvents > threshold) alert()
 * 
 * 5. Clear old sessions to manage database size
 *    db.clearSessionEvents(oldSessionId)
 * 
 * =====================
 * EXAMPLE QUERIES
 * =====================
 * 
 * Get all critical events in session:
 *   events = logger.getEventsBySeverity('critical')
 * 
 * Get sleep events from last 5 minutes:
 *   now = Date.now()
 *   events = logger.getEventsInTimeRange(now - 300000, now)
 *                    .filter(e => e.type === 'SLEEP_DETECTED')
 * 
 * Get session summary:
 *   summary = logger.getSessionSummary()
 *   console.log(`${summary.totalEvents} events in ${summary.duration}s`)
 * 
 * Export for reporting:
 *   data = logger.exportSession()
 *   csv = logger.exportAsCSV()
 *   // Send to backend for report generation
 * 
 * Get high-confidence events only:
 *   events = logger.getSessionEvents()
 *                   .filter(e => e.data.confidence > 0.85)
 */
