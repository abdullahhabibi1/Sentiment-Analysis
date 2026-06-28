# Sleep Detection Feature - Test Guide

## Overview
The sleep detection feature now properly detects when a student's eyes are closed for **10+ consecutive seconds** and logs this event.

## Technical Implementation

### Backend Rules (AIEngine & SleepDetectionService)

**Eye Aspect Ratio (EAR) Thresholds:**
- `EAR < 0.10`: Critical - Eyes completely closed (Sleep Score: 95)
- `EAR < 0.15`: High drowsiness - **SLEEP DETECTION THRESHOLD** (Sleep Score: 80)
- `EAR < 0.20`: Moderate drowsiness (Sleep Score: 60)
- `EAR < 0.25`: Light drowsiness (Sleep Score: 30)
- `EAR >= 0.25`: Eyes open (Sleep Score: 0)

**Sleep Detection Rule:**
- Sleep is detected when eyes remain closed (`EAR < 0.15`) for **10 consecutive seconds**
- Brief blinks (< 200ms) are ignored and don't reset the counter
- Each sleep event increments the **Sleep Counter** by 1
- UI shows visual alert (red flash) when sleep is detected

### Frontend Integration (App.jsx)

1. **Eye Tracking Service** calculates `smoothedEAR` from facial landmarks
2. **Sleep Detection Service** processes eye closure duration
3. When threshold is crossed, `sleepDetected = true` (once per session)
4. App increments `sleepCount` and shows visual alert
5. **Real-time Display**: Sleep count visible in the statistics panel

## How to Test

### Test 1: Manual Sleep Detection (10 seconds)
1. **Start the app** with camera enabled
2. **Look directly at camera** (frontal position)
3. **Slowly close eyes completely** and keep them closed
4. **Wait 10+ seconds** with eyes fully closed
5. **Expected Result:**
   - Console shows: `[SLEEP-DETECTION] 🛌 SLEEP TRIGGERED! Eyes closed for 10+ seconds`
   - Sleep counter increments by 1
   - Sleep card flashes red for 3 seconds
   - Console shows: `[SLEEP-COUNT] Incremented from X to Y`

### Test 2: Brief Blink (Should NOT count as sleep)
1. **Keep eyes open normally**
2. **Blink naturally** (100-200ms closure)
3. **Expected Result:**
   - Sleep counter should NOT increment
   - Console shows: `[SLEEP] Brief blink detected, suppressing sleep check`

### Test 3: Partial Eye Closure (Should warn, not trigger at first)
1. **Close eyes partially** (squint)
2. **Keep them partially closed for 5-7 seconds**
3. **Expected Result:**
   - Console shows: `⚠️ Eyes closed X seconds (threshold: 10s)`
   - Sleep counter remains unchanged
   - After 10 seconds → Sleep detected

### Test 4: Eye Reopens Before 10 Seconds
1. **Close eyes completely**
2. **Wait 8 seconds**
3. **Open eyes immediately**
4. **Expected Result:**
   - Console shows: `👁️ Eyes opened after 8.0s closure`
   - Sleep counter should NOT increment
   - Console shows interruption if in session

### Test 5: Multiple Sleep Events
1. **Close eyes for 10+ seconds** (sleep event #1)
2. **Open eyes for 2-3 seconds**
3. **Close eyes again for 10+ seconds** (sleep event #2)
4. **Expected Result:**
   - Sleep counter increments twice
   - Two separate sleep sessions logged
   - Each triggers visual alert

## Console Debugging

### Debug Logs to Look For

**Every 5 frames** (with eyes closed):
```
👁️ EYE DATA: {
  leftEAR: 0.1234,
  rightEAR: 0.1456,
  avgEAR: 0.1345,
  smoothedEAR: 0.1400,
  threshold: 0.15,
  isSleepThreshold: "✅ YES (EYES CLOSED)" or "❌ NO (EYES OPEN)",
  blinkData: ""
}
```

**When eyes close:**
```
[SLEEP-DETECTION] 👁️ Eyes closed detected (EAR: 0.1200 < 0.15) - starting closure timer
```

**During sustained closure:**
```
[SLEEP-DETECTION] 👁️ Eyes closed 5.2s...
[SLEEP-DETECTION] ⚠️ Eyes closed 5.5s (threshold: 10s)
```

**When sleep threshold reached:**
```
[SLEEP-DETECTION] 🛌 SLEEP TRIGGERED! Eyes closed for 10+ seconds
[SLEEP] SLEEP DETECTED - Eyes closed 10+ seconds!
[SLEEP-COUNT] Incremented from 0 to 1
```

**When eyes reopen:**
```
[SLEEP-DETECTION] 👁️ Eyes opened after 10.2s closure (EAR: 0.3500)
```

## Troubleshooting

### Sleep Not Detected?

1. **Check EAR values in console**
   - If `smoothedEAR` shows > 0.15 even with eyes closed → Camera angle issue
   - Solution: Move closer to camera, ensure frontal face position

2. **Verify 10-second window**
   - Use console timestamps to measure exact duration
   - Ensure continuous closure (no blinking)

3. **Check if eyes are sufficiently closed**
   - Partial closure may not reach the 0.15 threshold
   - Close eyes completely (as if sleeping)

### False Positives?

1. **Squinting or lighting issues**
   - Dark lighting can make eyes appear closed when not
   - Solution: Improve lighting conditions

2. **Face position**
   - If face is at angle, eye detection accuracy decreases
   - Solution: Look straight at camera

### Console Shows No Messages?

1. **Check if sleep detection service initialized**
   - Look for: `[SLEEP-SERVICE] Initialized with EAR threshold: 0.15`

2. **Verify eye tracking working**
   - Check if `👁️ EYE DATA` logs appear every 5 frames

3. **Check browser console for errors**
   - Press F12 → Console tab
   - Look for any red error messages

## Performance Notes

- Sleep detection runs every frame (30fps typically)
- EAR is smoothed over 30 frames for stability
- Minimal CPU impact (< 1-2%)
- No audio alerts enabled (visual only for stability)

## Next Steps (Future Enhancements)

- [ ] Audio alert when sleep detected
- [ ] Alert teacher via notification
- [ ] Send alert to parent's mobile app
- [ ] Log to database for analytics
- [ ] Generate report of sleep events per session
- [ ] Compare sleep patterns across days

---

## Configuration

To adjust sleep detection parameters, edit [SleepDetectionService.js](src/services/SleepDetectionService.js):

```javascript
this.earThreshold = 0.15;           // Eye closure threshold
this.sleepThresholdSeconds = 10;    // Duration before triggering (in seconds)
```

To adjust sleep score calculation, edit [AIEngine.js](src/services/AIEngine.js):

```javascript
calculateSleep(eyeAspectRatio = 0.3) {
  // Adjust score thresholds here
}
```
