/**
 * SESSION TRACKING & REPORT GENERATION INTEGRATION GUIDE
 * 
 * This guide shows how to integrate SessionTracker and SessionReportManager
 * into your App.jsx to:
 * 1. Track session metadata during monitoring
 * 2. Prevent JSON downloads during active monitoring
 * 3. Generate PDF report only when monitoring stops
 */

// ============================================================================
// STEP 1: Add imports at the top of App.jsx
// ============================================================================

import { SessionTracker } from './services/SessionTracker.js';
import { SessionReportManager } from './services/SessionReportManager.js';

// ============================================================================
// STEP 2: Add refs and state near the top of the App component
// ============================================================================

function App() {
  // ... existing code ...

  // Add these new refs and state
  const sessionTrackerRef = useRef(new SessionTracker());
  const sessionReportManagerRef = useRef(null);
  const [monitoringActive, setMonitoringActive] = useState(false);
  const [sessionSummary, setSessionSummary] = useState(null);
  const [reportReady, setReportReady] = useState(false);

  // ============================================================================
  // STEP 3: Update the monitoring start function
  // ============================================================================

  // Around line 441, in the function that starts monitoring, add:
  const startMonitoring = async () => {
    try {
      // ... existing start monitoring code ...

      // START SESSION TRACKING
      sessionTrackerRef.current.startSession();
      setMonitoringActive(true);
      console.log('[App] Session tracking started');

      // Initialize report manager
      sessionReportManagerRef.current = new SessionReportManager(sessionTrackerRef.current);

      // ... rest of monitoring start code ...
    } catch (error) {
      console.error('Error starting monitoring:', error);
    }
  };

  // ============================================================================
  // STEP 4: Update session data collection during monitoring
  // ============================================================================

  // Wherever you update metrics (probably in the detect loop), add:
  const updateSessionMetrics = () => {
    if (sessionTrackerRef.current.isSessionActive()) {
      sessionTrackerRef.current.updateSessionData({
        focusCount,
        sleepCount,
        stressCount,
        confusionCount,
        multiplePersonCount,
        engagementScore,
        frameCount: frameCounterRef.current,
        timestamp: new Date().toISOString(),
      });
    }
  };

  // Call updateSessionMetrics periodically (e.g., every 2-3 seconds)
  // Add in your effects or timers

  // ============================================================================
  // STEP 5: Update the monitoring stop function
  // ============================================================================

  // Around line 542, update the stop monitoring code:
  const stopMonitoring = async () => {
    try {
      // ... existing stop monitoring code ...

      // END SESSION TRACKING
      const sessionData = sessionTrackerRef.current.endSession();
      sessionReportManagerRef.current.generateSessionReport();
      
      setMonitoringActive(false);
      setReportReady(true);
      
      const summary = sessionReportManagerRef.current.getSessionSummary();
      setSessionSummary(summary);

      console.log('[App] Session ended:', summary);

      // Save to database and persistence as usual
      // ... rest of existing code ...

      // AUTOMATICALLY DOWNLOAD REPORT
      sessionReportManagerRef.current.downloadReport();

      alert('✅ Monitoring completed! PDF report downloaded.');

    } catch (error) {
      console.error('Error stopping monitoring:', error);
    }
  };

  // ============================================================================
  // STEP 6: Update export functions to respect session tracking
  // ============================================================================

  // Update exportSessionDataJson function (around line 1200):
  const exportSessionDataJson = async () => {
    // CHECK: Prevent JSON download during monitoring
    if (sessionTrackerRef.current.isSessionActive()) {
      const message = sessionTrackerRef.current.getBlockedDownloadMessage();
      console.warn(message);
      alert(message);
      return; // Block download
    }

    // ... rest of existing export JSON code ...
  };

  // Similarly update exportBehaviorEvents:
  const exportBehaviorEvents = async () => {
    // CHECK: Prevent during monitoring
    if (sessionTrackerRef.current.isSessionActive()) {
      const message = sessionTrackerRef.current.getBlockedDownloadMessage();
      console.warn(message);
      alert(message);
      return; // Block download
    }

    // ... rest of existing export events code ...
  };

  // Similarly update exportSessionDataCsv:
  const exportSessionDataCsv = async () => {
    // CHECK: Prevent during monitoring
    if (sessionTrackerRef.current.isSessionActive()) {
      const message = sessionTrackerRef.current.getBlockedDownloadMessage();
      console.warn(message);
      alert(message);
      return; // Block download
    }

    // ... rest of existing CSV export code ...
  };

  // ============================================================================
  // STEP 7: Add button handlers for post-monitoring actions
  // ============================================================================

  const handleDownloadReport = () => {
    if (reportReady && sessionReportManagerRef.current) {
      sessionReportManagerRef.current.downloadReport();
      alert('📥 Report downloaded!');
    } else {
      alert('⚠️ No report available. Run a monitoring session first.');
    }
  };

  const handleExportSessionData = async () => {
    if (reportReady && sessionReportManagerRef.current) {
      await sessionReportManagerRef.current.exportSessionData('json');
      alert('💾 Session data exported!');
    }
  };

  const handleExportBoth = async () => {
    if (reportReady && sessionReportManagerRef.current) {
      await sessionReportManagerRef.current.exportSessionData('both');
      alert('📦 Report and data exported!');
    }
  };

  // ============================================================================
  // STEP 8: Add UI indicators for session status
  // ============================================================================

  // In your JSX render, add somewhere visible:
  return (
    <div>
      {/* ... existing UI ... */}

      {/* Session Status Indicator */}
      <div className="fixed top-4 right-4 p-4 rounded-lg shadow-lg">
        {monitoringActive ? (
          <div className="bg-red-100 border-l-4 border-red-600 text-red-800 p-3">
            <p className="font-semibold">🔴 Monitoring Active</p>
            <p className="text-sm">JSON downloads are blocked</p>
          </div>
        ) : reportReady ? (
          <div className="bg-green-100 border-l-4 border-green-600 text-green-800 p-3">
            <p className="font-semibold">✅ Report Ready</p>
            <p className="text-sm">Session: {sessionSummary?.duration}</p>
          </div>
        ) : (
          <div className="bg-blue-100 border-l-4 border-blue-600 text-blue-800 p-3">
            <p className="font-semibold">⏳ Idle</p>
            <p className="text-sm">Start monitoring to begin</p>
          </div>
        )}
      </div>

      {/* Export Buttons - Only enabled when not monitoring */}
      {!monitoringActive && (
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleDownloadReport}
            disabled={!reportReady}
            className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400"
          >
            📥 Download Report
          </button>
          <button
            onClick={handleExportSessionData}
            disabled={!reportReady}
            className="px-4 py-2 bg-green-600 text-white rounded disabled:bg-gray-400"
          >
            💾 Export Session Data
          </button>
          <button
            onClick={handleExportBoth}
            disabled={!reportReady}
            className="px-4 py-2 bg-purple-600 text-white rounded disabled:bg-gray-400"
          >
            📦 Export All
          </button>
        </div>
      )}

      {/* ... rest of existing UI ... */}
    </div>
  );
}

// ============================================================================
// SUMMARY OF CHANGES
// ============================================================================

/*
BENEFITS:
✅ Session metadata tracked automatically
✅ JSON downloads blocked during active monitoring
✅ PDF report generated automatically when monitoring stops
✅ Prevents accidental data loss or confusion
✅ Clear UI feedback on session status
✅ Flexible export options (PDF, JSON, or both)

FILES CHANGED:
1. App.jsx - Add imports, refs, and state
2. App.jsx - Update start/stop monitoring functions
3. App.jsx - Update export functions to check session status
4. App.jsx - Add UI indicators and buttons

NEW FILES:
1. SessionTracker.js - Tracks session during monitoring
2. SessionReportManager.js - Manages report generation
3. ReportGenerator.js - (Already created, uses this)
4. ReportExporter.js - (Already created, uses this)

WORKFLOW:
1. User clicks "Start Monitoring"
   → SessionTracker starts tracking
   → JSON downloads are blocked
   
2. User clicks "Stop Monitoring"
   → Session ends and metrics collected
   → PDF report auto-generated
   → Report auto-downloaded
   → UI shows "Report Ready"
   
3. User can export JSON or get another copy of PDF
   → SessionReportManager provides these options
*/

export default App;
