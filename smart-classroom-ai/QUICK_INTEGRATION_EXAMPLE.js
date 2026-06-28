/**
 * QUICK IMPLEMENTATION EXAMPLE
 * Copy-paste ready code for App.jsx integration
 */

// ============================================================================
// ADD TO IMPORTS (Top of App.jsx)
// ============================================================================

import { SessionTracker } from './services/SessionTracker.js';
import { SessionReportManager } from './services/SessionReportManager.js';

// ============================================================================
// ADD TO COMPONENT STATE (Inside App function, near other useRef/useState)
// ============================================================================

const sessionTrackerRef = useRef(new SessionTracker());
const sessionReportManagerRef = useRef(null);
const [monitoringActive, setMonitoringActive] = useState(false);
const [reportReady, setReportReady] = useState(false);

// ============================================================================
// UPDATE: EXPORT SESSION DATA JSON (Find existing function ~line 1200)
// ============================================================================

// BEFORE: (Current code)
/*
const exportSessionDataJson = async () => {
  try {
    // ... existing code ...
    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
    // ... download code ...
  }
};
*/

// AFTER: (Updated code with session tracking)
const exportSessionDataJson = async () => {
  // BLOCK DOWNLOAD IF MONITORING
  if (sessionTrackerRef.current.isSessionActive()) {
    alert('📊 Monitoring in progress. JSON download is disabled.\nPDF report will be generated when monitoring stops.');
    return;
  }

  try {
    const sessionData = {
      timestamp: new Date().toISOString(),
      duration: elapsedTime,
      engagementScore,
      focusCount,
      sleepCount,
      stressCount,
      confusionCount,
      multiplePersonCount,
      emotionHistory,
      alerts: behaviorAlerts,
    };

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `session_${dateStr}.json`;

    if (electron.isElectron) {
      const result = await electron.saveJson(sessionData, filename);
      if (result.success) {
        alert(`Session data exported to ${filename}`);
      } else {
        console.error('Export error:', result.error);
      }
    } else {
      const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    console.error('JSON export error:', error);
  }
};

// ============================================================================
// UPDATE: EXPORT BEHAVIOR EVENTS (Find existing function ~line 1310)
// ============================================================================

const exportBehaviorEvents = async () => {
  // BLOCK DOWNLOAD IF MONITORING
  if (sessionTrackerRef.current.isSessionActive()) {
    alert('📊 Monitoring in progress. Event download is disabled.\nData will be saved with PDF report when monitoring stops.');
    return;
  }

  try {
    if (!behaviorEventLoggerRef.current || !dbServiceRef.current) {
      alert('No behavior data available');
      return;
    }

    const buffer = behaviorEventLoggerRef.current.getBuffer();

    const eventsData = {
      exportedAt: new Date().toISOString(),
      totalEvents: buffer.length,
      events: buffer,
    };

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `behavior_events_${dateStr}.json`;

    if (electron.isElectron) {
      const result = await electron.saveJson(eventsData, filename);
      if (result.success) {
        alert(`Behavior events exported to ${filename} (${buffer.length} events)`);
      } else {
        console.error('Export error:', result.error);
      }
    } else {
      const blob = new Blob([JSON.stringify(eventsData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    console.error('Events export error:', error);
  }
};

// ============================================================================
// UPDATE: START MONITORING (Find existing function ~line 400-450)
// ============================================================================

// ADD at the beginning of your start monitoring function:
const startMonitoringSegment = `
  // START SESSION TRACKING
  sessionTrackerRef.current.startSession();
  setMonitoringActive(true);
  sessionReportManagerRef.current = new SessionReportManager(sessionTrackerRef.current);
  console.log('[App] Monitoring session started');
`;

// ============================================================================
// UPDATE: STOP MONITORING (Find existing function ~line 500-550)
// ============================================================================

// REPLACE this section (around line 541-546):
/*
  setCameraOn(false);
  generateInsights();
  await generatePDFReport();
  await loadHistoricalAnalytics();
*/

// WITH THIS:
/*
  setCameraOn(false);

  // END SESSION TRACKING
  const sessionData = sessionTrackerRef.current.endSession();
  console.log('[App] Session ended:', sessionData);
  setMonitoringActive(false);

  // Initialize report manager and generate report
  if (sessionReportManagerRef.current) {
    await sessionReportManagerRef.current.generateSessionReport();
    setReportReady(true);
    
    // Auto-download PDF
    sessionReportManagerRef.current.downloadReport();
    console.log('[App] PDF report generated and downloaded');
  }

  generateInsights();
  await loadHistoricalAnalytics();
*/

// ============================================================================
// ADD: UPDATE SESSION METRICS (Optional but recommended)
// ============================================================================

// Add this effect to update session metrics periodically during monitoring:
useEffect(() => {
  if (!monitoringActive || !sessionTrackerRef.current) return;

  const metricsInterval = setInterval(() => {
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
  }, 3000); // Update every 3 seconds

  return () => clearInterval(metricsInterval);
}, [monitoringActive, focusCount, sleepCount, stressCount, confusionCount, multiplePersonCount, engagementScore]);

// ============================================================================
// ADD: STATUS INDICATOR (In JSX render section)
// ============================================================================

// Add somewhere in your return JSX (top-right corner recommended):
{monitoringActive && (
  <div className="fixed top-4 right-4 p-4 bg-red-100 border-l-4 border-red-600 rounded shadow-lg">
    <p className="font-semibold text-red-800">🔴 Monitoring Active</p>
    <p className="text-sm text-red-700">JSON downloads disabled</p>
  </div>
)}

{!monitoringActive && reportReady && (
  <div className="fixed top-4 right-4 p-4 bg-green-100 border-l-4 border-green-600 rounded shadow-lg">
    <p className="font-semibold text-green-800">✅ Report Ready</p>
    <p className="text-sm text-green-700">PDF has been downloaded</p>
  </div>
)}

// ============================================================================
// OPTIONAL: ADD DOWNLOAD BUTTONS IN UI
// ============================================================================

const handleDownloadReportAgain = () => {
  if (reportReady && sessionReportManagerRef.current) {
    sessionReportManagerRef.current.downloadReport();
    alert('📥 Report downloaded!');
  }
};

const handleExportSessionJson = async () => {
  if (reportReady && sessionReportManagerRef.current) {
    await sessionReportManagerRef.current.exportSessionData('json');
    alert('💾 Session data exported!');
  }
};

// Add buttons to your UI:
{reportReady && (
  <div className="flex gap-2 mt-4">
    <button
      onClick={handleDownloadReportAgain}
      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
    >
      📥 Download Report Again
    </button>
    <button
      onClick={handleExportSessionJson}
      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
    >
      💾 Export Session Data (JSON)
    </button>
  </div>
)}

// ============================================================================
// SUMMARY OF CHANGES
// ============================================================================

/*
IMPLEMENTATION CHECKLIST:

✅ 1. Add imports at top
   - import SessionTracker
   - import SessionReportManager

✅ 2. Add refs and state
   - sessionTrackerRef
   - sessionReportManagerRef
   - monitoringActive state
   - reportReady state

✅ 3. Update export functions
   - Add session check to exportSessionDataJson
   - Add session check to exportBehaviorEvents
   - Block downloads if monitoring active

✅ 4. Update monitoring functions
   - Call sessionTrackerRef.current.startSession() at start
   - Call sessionTrackerRef.current.endSession() at stop
   - Generate report auto when monitoring stops

✅ 5. Add UI indicators
   - Status badge showing monitoring state
   - Download buttons for completed sessions

✅ 6. (Optional) Add metrics update effect
   - Update session metrics every 3 seconds
   - Ensures accurate reporting

TESTING:

1. Start monitoring
   - Verify red status badge appears
   - Try to export JSON - should be blocked

2. Stop monitoring
   - Verify PDF auto-downloads
   - Verify green status badge appears
   - Verify JSON export now works

3. Download again
   - Click download button
   - Should download same report
*/

export default App;
