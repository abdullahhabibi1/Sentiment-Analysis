# Stress Detection Feature - 15 Second Threshold

## Overview

The app now detects **sustained stress** when a person shows angry or fearful emotions **continuously for 15+ seconds** and displays it on the UI with visual alerts.

## How It Works

### Detection Logic

Stress is detected when:

- Angry emotion > 0.5 OR Fearful emotion > 0.5
- Continuously for 15+ seconds (1500 frames at default settings)
- Triggers automatically when threshold crossed

### Visual Indicators

When stress is detected after 15 seconds:

1. Orange Flash Alert on the stress counter
   - Background: Light orange/yellow (#fef3c7)
   - Border: Orange (#f59e0b)
   - Glow effect for 3 seconds

2. Console Log: Shows detection message with stress level

3. Stress Counter: Increments once per sustained stress event

### Console Output

When stress is detected:

```text
😰 STRESS DETECTED - Angry/Fearful emotions sustained for 15+ seconds!
[STRESS-COUNT] Incremented from 0 to 1
```

## Implementation Details

### Service: StressDetectionService

**Location:** src/services/StressDetectionService.js

**Key Features:**

- Tracks stress duration in real-time
- Detects when emotions cross 0.5 threshold
- Records stress events with metadata
- Maintains statistics (total detections, duration, peak stress)
- Provides debug information

**Configuration:**

```javascript
{
  stressThreshold: 0.5,              // Anger/Fear threshold
  stressDurationThreshold: 15000     // 15 seconds in milliseconds
}
```

### Integration in App.jsx

**Initialization:**

```javascript
stressDetectionRef.current = new StressDetectionService({
  stressThreshold: 0.5,
  stressDurationThreshold: 15000,  // 15 seconds
});
```

**Processing:**

```javascript
// Every frame in detection loop
const stressData = stressDetectionRef.current?.processFrame(
  smooth,           // Emotion scores { angry, fearful, ... }
  Date.now()       // Current timestamp
);

// Check if stress detected (crossed 15-second threshold)
if (stressData?.stressDetected) {
  setStressCount(prev => prev + 1);  // Increment counter
  // Show visual alert on UI
}
```

## Behavior & Timeline

### Example Scenario

**Timeline:**

```text
Time 0s    → Angry emotion appears (angry: 0.6)
            → Stress session STARTS
            → Console: "✓ Stress session started"

Time 5s    → Angry still high (angry: 0.7)
            → Session continues
            → Duration: 5000ms

Time 10s   → Angry still high (angry: 0.65)
            → Session continues
            → Duration: 10000ms

Time 15s   → Angry still high (angry: 0.6)
            → THRESHOLD CROSSED (15000ms reached)
            → Stress DETECTED!
            → stressCount increments
            → Console log + UI flash

Time 16s   → Angry drops (angry: 0.3)
            → Stress session ENDS
            → Ready for next detection
```

### Reset Between Sessions

- Stress sessions are independent for each detection event
- After stress ends, system resets and waits for next stress trigger
- Multiple stress events can be detected in same session (separate events)

## UI Display

### Stress Counter Box

**Element:** `[data-metric="stress"]`

**On Stress Detection:**

- Background flashes orange/yellow (#fef3c7)
- Border turns orange (#f59e0b)
- Glow effect appears for 3 seconds
- Stress counter number increments

**Example Flow:**

```text
Stress Counter: 0
  ↓
(Person stressed for 15 seconds)
  ↓
UI flashes orange/yellow
  ↓
Stress Counter: 1  ← Incremented
```

## Differences from Previous Implementation

### Before

- Stress counter incremented every frame where angry/fearful > 0.5
- Result: Rapid increments (10+ per second if emotions high)
- No duration tracking
- Not reliable for measuring actual stress events

### After

- Stress counter increments only when 15-second threshold crossed
- Result: One increment per sustained stress event
- Full duration tracking
- Reliable event detection
- Visual alerts on UI

## Customization

### Change Duration Threshold

Edit in App.jsx (where stressDetectionRef is initialized):

```javascript
stressDetectionRef.current = new StressDetectionService({
  stressThreshold: 0.5,
  stressDurationThreshold: 20000,  // Change 15s to 20s
});
```

**Common durations:**

- 10000ms = 10 seconds (very sensitive)
- 15000ms = 15 seconds (recommended)
- 20000ms = 20 seconds (less sensitive)
- 30000ms = 30 seconds (very conservative)

### Change Stress Threshold

```javascript
stressDetectionService = new StressDetectionService({
  stressThreshold: 0.6,            // Change from 0.5 to 0.6
  stressDurationThreshold: 15000,
});
```

**Threshold levels:**

- 0.3 = Very sensitive (detects minor stress)
- 0.5 = Balanced (current setting)
- 0.7 = Less sensitive (only strong emotions)
- 0.9 = Only extreme stress

## Debug Information

### Get Stress Statistics

In browser console:

```javascript
console.log(stressDetectionRef?.current?.getStatistics());
```

Output:

```javascript
{
  totalStressDetections: 3,
  totalStressDuration: 52000,           // milliseconds
  averageStressDuration: 17333,         // milliseconds
  maxConsecutiveStressDuration: 22000,  // milliseconds
  currentSessionDuration: null          // null if no active session
}
```

### View Debug Log

```javascript
console.log(stressDetectionRef?.current?.getDebugInfo());
```

## Files Modified

- src/services/StressDetectionService.js - NEW service
- src/App.jsx - Integrated stress detection + visual alerts

## Testing

### Manual Test Steps

1. Start the app
2. Show angry or fearful face (frown, look scared)
3. Hold for 15+ seconds - keep the emotion strong
4. Watch for:
   - Console log: "😰 STRESS DETECTED..."
   - UI counter flashes orange/yellow
   - Stress counter increments

### Test Scenarios

1. Quick stress (less than 15 seconds)

- Show anger for 10 seconds
- Expected: No detection, no counter increment

1. Sustained stress (more than 15 seconds)

- Show anger/fear for 20 seconds
- Expected: Detection, counter +1, UI flash

1. Multiple stress events

- Stress for 15s, relax, stress again for 15s
- Expected: Counter increments twice

## Summary

| Feature | Value |
| --- | --- |
| Duration Threshold | 15 seconds |
| Emotion Threshold | angry OR fearful greater than 0.5 |
| Counter Increment | Once per sustained event |
| Visual Alert | Orange flash (3 seconds) |
| Alert Color | #fef3c7 (background), #f59e0b (border) |
| Console Logging | Enabled with timestamps |
| Statistics Tracking | Yes (total, average, max) |
