/**
 * All Services Combined - Detection, Database, and Reporting
 */

import jsPDF from 'jspdf';
import { EyeTrackingService } from './services/EyeTrackingService.js';
import { HeadPoseService } from './services/HeadPoseService.js';
import { BehaviorEventLogger } from './services/BehaviorEventLogger.js';
import { FilePersistenceService } from './services/FilePersistenceService.js';
import { electronBridge } from './services/ElectronBridge.js';

export { electronBridge, FilePersistenceService };

// ============= DETECTION SERVICE =============

export class DetectionService {
  constructor() {
    this.sessionMetrics = {
      focusCount: 0,
      sleepCount: 0,
      multiplePersonCount: 0,
      // Behavioral counters and scores
      stressDetected: 0,
      confusionDetected: 0,
      frustrationDetected: 0,
      confidenceScore: 0,
      // Counters for blink/gaze/head movement
      blinkCount: 0,
      eyeClosureCount: 0,
      headMovementCount: 0,
      gazeChangeCount: 0,
      lookingDownCount: 0,
      lookingLeftRightCount: 0,
      // Scores (0-100)
      stressScore: 0,
      confusionScore: 0,
      frustrationScore: 0,
      attentionSpan: [],
      distractionCount: 0,
      headPoseAngles: [],
      eyeGazeDirection: [],
      screenWatchingTime: 0,
      awayFromScreenTime: 0,
      standingDetected: 0,
      leavingSeatDetected: 0,
      suddenMovement: 0,
      totalDetectionFrames: 0,
      sessionStartTime: Date.now(),
    };
    
    this.alerts = [];
  }

  // Register a blink occurrence
  registerBlink() {
    this.sessionMetrics.blinkCount = (this.sessionMetrics.blinkCount || 0) + 1;
  }

  // Register head movement occurrences
  registerHeadMovement(isSignificant) {
    if (isSignificant) {
      this.sessionMetrics.headMovementCount = (this.sessionMetrics.headMovementCount || 0) + 1;
    }
  }

  // Register gaze direction changes or counts
  registerGazeDirection(direction) {
    if (!this.sessionMetrics._lastGazeDirection) {
      this.sessionMetrics._lastGazeDirection = direction;
      return;
    }

    if (this.sessionMetrics._lastGazeDirection !== direction) {
      this.sessionMetrics.gazeChangeCount = (this.sessionMetrics.gazeChangeCount || 0) + 1;

      if (direction === 'Left' || direction === 'Right') {
        this.sessionMetrics.lookingLeftRightCount = (this.sessionMetrics.lookingLeftRightCount || 0) + 1;
      }
      if (direction === 'Down') {
        this.sessionMetrics.lookingDownCount = (this.sessionMetrics.lookingDownCount || 0) + 1;
      }
    }

    this.sessionMetrics._lastGazeDirection = direction;
  }

  computeStressScore(expressions = {}) {
    const total = Math.max(1, this.sessionMetrics.totalDetectionFrames);
    const angryPct = (expressions.angry || 0) * 100;
    const fearPct = (expressions.fear || 0) * 100;
    const headMovementPct = ((this.sessionMetrics.headMovementCount || 0) / total) * 100;
    const eyeClosurePct = ((this.sessionMetrics.eyeClosureCount || 0) / total) * 100;

    let score = angryPct + fearPct + headMovementPct + eyeClosurePct;
    score = Math.max(0, Math.min(100, Math.round(score)));
    this.sessionMetrics.stressScore = score;
    this.sessionMetrics.stressFlag = score >= 50 || (expressions.angry || 0) > 0.6 || (expressions.fear || 0) > 0.6;
    return score;
  }

  computeConfusionScore(expressions = {}) {
    const total = Math.max(1, this.sessionMetrics.totalDetectionFrames);
    const surprisePct = (expressions.surprised || 0) * 100;
    const lookingLRPct = ((this.sessionMetrics.lookingLeftRightCount || 0) / total) * 100;
    const attention = this.getAttentionStats();
    const unfocusedPct = 100 - (Number(attention.focusPercentage) || 0);

    let score = surprisePct + lookingLRPct + unfocusedPct;
    score = Math.max(0, Math.min(100, Math.round(score)));
    this.sessionMetrics.confusionScore = score;
    this.sessionMetrics.confusionFlag = score >= 45 || (expressions.surprised || 0) > 0.5;
    return score;
  }

  computeFrustrationScore(expressions = {}) {
    const total = Math.max(1, this.sessionMetrics.totalDetectionFrames);
    const angryPct = (expressions.angry || 0) * 100;
    const lookingDownPct = ((this.sessionMetrics.lookingDownCount || 0) / total) * 100;
    const lowEngagementPct = 100 - (this.sessionMetrics.engagementScore || 0);

    let score = angryPct + lookingDownPct + lowEngagementPct;
    score = Math.max(0, Math.min(100, Math.round(score)));
    this.sessionMetrics.frustrationScore = score;
    this.sessionMetrics.frustrationFlag = score >= 50 || ((expressions.angry || 0) > 0.6 && lowEngagementPct > 20);
    return score;
  }

  analyzeBehavior(expressions) {
    const behaviors = {
      stressed: this.detectStress(expressions),
      confused: this.detectConfusion(expressions),
      frustrated: this.detectFrustration(expressions),
      confident: this.detectConfidence(expressions),
    };

    if (behaviors.stressed) this.sessionMetrics.stressDetected++;
    if (behaviors.confused) this.sessionMetrics.confusionDetected++;
    if (behaviors.frustrated) this.sessionMetrics.frustrationDetected++;
    if (behaviors.confident) this.sessionMetrics.confidenceScore++;

    // simple eye closure blink registration
    if (expressions && typeof expressions.closed !== 'undefined') {
      if (expressions.closed > 0.6) {
        this.registerBlink();
        this.sessionMetrics.eyeClosureCount = (this.sessionMetrics.eyeClosureCount || 0) + 1;
      }
    }

    // compute scores
    try {
      this.computeStressScore(expressions);
      this.computeConfusionScore(expressions);
      this.computeFrustrationScore(expressions);
    } catch (e) {
      console.error('Score compute error', e);
    }

    return behaviors;
  }

  detectStress(expressions) {
    return (expressions.fear > 0.6 || (expressions.sad > 0.5 && expressions.neutral > 0.4)) &&
           expressions.closed > 0.3;
  }

  detectConfusion(expressions) {
    return expressions.neutral > 0.6 && expressions.surprised > 0.3;
  }

  detectFrustration(expressions) {
    return expressions.angry > 0.6 && expressions.sad > 0.3;
  }

  detectConfidence(expressions) {
    return expressions.happy > 0.6 && expressions.fear < 0.2;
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
      neckMovement: this.detectNeckMovement(horizontalAngle, verticalAngle)
    };
  }

  getHeadDirection(h, v) {
    if (h < -20) return "Left";
    if (h > 20) return "Right";
    if (v < -15) return "Up";
    if (v > 15) return "Down";
    return "Center";
  }

  detectNeckMovement(h, v) {
    return Math.sqrt(h * h + v * v) > 30 ? "Significant" : "Normal";
  }

  trackEyeGaze(landmarks, videoWidth, videoHeight) {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const leftEyeCenter = {
      x: (leftEye[0].x + leftEye[3].x) / 2,
      y: (leftEye[1].y + leftEye[4].y) / 2
    };

    const rightEyeCenter = {
      x: (rightEye[0].x + rightEye[3].x) / 2,
      y: (rightEye[1].y + rightEye[4].y) / 2
    };

    const gazeX = (leftEyeCenter.x + rightEyeCenter.x) / 2;
    const gazeY = (leftEyeCenter.y + rightEyeCenter.y) / 2;

    const gazePercentX = (gazeX / videoWidth) * 100;
    const gazePercentY = (gazeY / videoHeight) * 100;

    const onScreen = gazePercentX > 10 && gazePercentX < 90 && 
                     gazePercentY > 10 && gazePercentY < 90;

    return {
      x: Math.round(gazeX),
      y: Math.round(gazeY),
      percentX: Math.round(gazePercentX),
      percentY: Math.round(gazePercentY),
      onScreen: onScreen,
      direction: this.getGazeDirection(gazePercentX, gazePercentY)
    };
  }

  getGazeDirection(x, y) {
    if (x < 30 && y < 30) return "Top-Left";
    if (x > 70 && y < 30) return "Top-Right";
    if (x < 30 && y > 70) return "Bottom-Left";
    if (x > 70 && y > 70) return "Bottom-Right";
    if (x < 30) return "Left";
    if (x > 70) return "Right";
    if (y < 30) return "Up";
    if (y > 70) return "Down";
    return "Center";
  }

  trackAttentionSpan(isFocused) {
    this.sessionMetrics.attentionSpan.push({
      timestamp: Date.now(),
      focused: isFocused
    });

    if (!isFocused) {
      this.sessionMetrics.distractionCount++;
    }

    if (this.sessionMetrics.attentionSpan.length > 100) {
      this.sessionMetrics.attentionSpan.shift();
    }
  }

  getAttentionStats() {
    const total = this.sessionMetrics.attentionSpan.length;
    if (total === 0) return { focusPercentage: 0, averageAttention: 0 };

    const focusedCount = this.sessionMetrics.attentionSpan.filter(a => a.focused).length;
    return {
      focusPercentage: Number(((focusedCount / total) * 100).toFixed(1)),
      distractionFrequency: this.sessionMetrics.distractionCount,
      averageAttention: Number(((focusedCount / total) * 100).toFixed(1))
    };
  }

  detectActivity(landmarks, expressions) {
    const activities = {
      standing: this.detectStanding(landmarks),
      leavingSeat: this.detectLeavingSeat(landmarks),
      suddenMovement: this.detectSuddenMovement(expressions),
    };

    if (activities.standing) this.sessionMetrics.standingDetected++;
    if (activities.leavingSeat) this.sessionMetrics.leavingSeatDetected++;
    if (activities.suddenMovement) this.sessionMetrics.suddenMovement++;

    return activities;
  }

  detectStanding(landmarks) {
    const nose = landmarks.getNose();
    return nose[3].y < 70;
  }

  detectLeavingSeat(landmarks) {
    const nose = landmarks.getNose()[3];
    return nose.x < 0 || nose.x > 1280 || nose.y < 0 || nose.y > 720;
  }

  detectSuddenMovement(expressions) {
    return expressions.surprised > 0.7 || expressions.fear > 0.6;
  }

  generateAlerts(metrics) {
    this.alerts = [];

    if ((metrics.sleepCount || 0) > 2) {
      this.alerts.push({
        type: 'SLEEP',
        severity: 'HIGH',
        message: 'Drowsiness detected - recommend break',
      });
    }

    if ((metrics.engagementScore || 0) < 50) {
      this.alerts.push({
        type: 'LOW_ATTENTION',
        severity: 'MEDIUM',
        message: 'Attention level low - student distracted',
      });
    }

    if ((metrics.multiplePersonCount || 0) > 0) {
      this.alerts.push({
        type: 'MULTIPLE_PERSONS',
        severity: 'HIGH',
        message: 'Multiple persons detected',
      });
    }

    if (this.sessionMetrics.stressDetected > 3) {
      this.alerts.push({
        type: 'STRESS',
        severity: 'MEDIUM',
        message: 'Stress indicators detected',
      });
    }

    return this.alerts;
  }

  getSessionSummary() {
    const duration = (Date.now() - this.sessionMetrics.sessionStartTime) / 1000;
    const stats = this.getAttentionStats();

    return {
      ...this.sessionMetrics,
      duration: Math.round(duration),
      attentionStats: stats,
      alerts: this.alerts,
    };
  }
}

// ============= DATABASE SERVICE =============

export class DatabaseService {
  constructor() {
    this.db = null;
    this.dbName = 'SmartClassroomDB';
    this.version = 2;
  }

  async ensureDbReady() {
    if (!this.db) {
      await this.init();
    }
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains('sessions')) {
          const sessionStore = db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
          sessionStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains('frames')) {
          const frameStore = db.createObjectStore('frames', { keyPath: 'id', autoIncrement: true });
          frameStore.createIndex('sessionId', 'sessionId', { unique: false });
          frameStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains('reports')) {
          const reportStore = db.createObjectStore('reports', { keyPath: 'id', autoIncrement: true });
          reportStore.createIndex('date', 'date', { unique: false });
        }

        if (!db.objectStoreNames.contains('alerts')) {
          const alertStore = db.createObjectStore('alerts', { keyPath: 'id', autoIncrement: true });
          alertStore.createIndex('sessionId', 'sessionId', { unique: false });
          alertStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains('behaviorEvents')) {
          const eventStore = db.createObjectStore('behaviorEvents', { keyPath: 'id', autoIncrement: true });
          eventStore.createIndex('sessionId', 'sessionId', { unique: false });
          eventStore.createIndex('timestamp', 'timestamp', { unique: false });
          eventStore.createIndex('type', 'type', { unique: false });
          eventStore.createIndex('severity', 'severity', { unique: false });
        }
      };
    });
  }

  async saveSession(sessionData) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['sessions'], 'readwrite');
    const store = transaction.objectStore('sessions');
    
    const session = {
      ...sessionData,
      timestamp: Date.now(),
      date: new Date().toISOString().split('T')[0]
    };

    return new Promise((resolve, reject) => {
      const request = store.add(session);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async updateSession(sessionId, sessionData) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['sessions'], 'readwrite');
    const store = transaction.objectStore('sessions');

    const existing = await new Promise((resolve, reject) => {
      const request = store.get(sessionId);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });

    if (!existing) {
      return null;
    }

    const updatedSession = {
      ...existing,
      ...sessionData,
      id: sessionId,
      updatedAt: Date.now(),
    };

    return new Promise((resolve, reject) => {
      const request = store.put(updatedSession);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getSessions(limit = 100) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['sessions'], 'readonly');
    const store = transaction.objectStore('sessions');
    const index = store.index('timestamp');

    return new Promise((resolve, reject) => {
      const request = index.openCursor(null, 'prev');
      const sessions = [];

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && sessions.length < limit) {
          sessions.push(cursor.value);
          cursor.continue();
        } else {
          resolve(sessions);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  async saveReport(reportData) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['reports'], 'readwrite');
    const store = transaction.objectStore('reports');

    const report = {
      ...reportData,
      timestamp: Date.now(),
      date: new Date().toISOString().split('T')[0]
    };

    return new Promise((resolve, reject) => {
      const request = store.add(report);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveFrameMetrics(sessionId, frameData) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['frames'], 'readwrite');
    const store = transaction.objectStore('frames');

    const frame = {
      sessionId,
      ...frameData,
      timestamp: Date.now(),
      date: new Date().toISOString().split('T')[0],
    };

    return new Promise((resolve, reject) => {
      const request = store.add(frame);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveAlert(sessionId, alertData) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['alerts'], 'readwrite');
    const store = transaction.objectStore('alerts');

    const alert = {
      sessionId,
      ...alertData,
      timestamp: Date.now(),
    };

    return new Promise((resolve, reject) => {
      const request = store.add(alert);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getDailyAnalytics(date) {
    const sessions = await this.getSessions(1000);
    const dailySessions = sessions.filter((s) => s.date === date);

    if (dailySessions.length === 0) {
      return {
        date,
        sessions: 0,
        avgEngagement: 0,
        totalFocusEvents: 0,
        totalSleepEvents: 0,
      };
    }

    const totalEngagement = dailySessions.reduce((sum, s) => sum + (Number(s.engagementScore) || 0), 0);
    const totalFocusEvents = dailySessions.reduce((sum, s) => sum + (Number(s.focusCount) || 0), 0);
    const totalSleepEvents = dailySessions.reduce((sum, s) => sum + (Number(s.sleepCount) || 0), 0);

    return {
      date,
      sessions: dailySessions.length,
      avgEngagement: Number((totalEngagement / dailySessions.length).toFixed(1)),
      totalFocusEvents,
      totalSleepEvents,
    };
  }

  async getWeeklyAnalytics() {
    const sessions = await this.getSessions(2000);
    const map = new Map();

    sessions.forEach((session) => {
      const key = session.date;
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          date: key,
          sessions: 0,
          engagementTotal: 0,
          focusEvents: 0,
          sleepEvents: 0,
        });
      }

      const day = map.get(key);
      day.sessions += 1;
      day.engagementTotal += Number(session.engagementScore) || 0;
      day.focusEvents += Number(session.focusCount) || 0;
      day.sleepEvents += Number(session.sleepCount) || 0;
    });

    return Array.from(map.values())
      .map((day) => ({
        date: day.date,
        sessions: day.sessions,
        avgEngagement: Number((day.engagementTotal / day.sessions).toFixed(1)),
        focusEvents: day.focusEvents,
        sleepEvents: day.sleepEvents,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
  }

  async saveBehaviorEvent(event) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['behaviorEvents'], 'readwrite');
    const store = transaction.objectStore('behaviorEvents');

    return new Promise((resolve, reject) => {
      const request = store.add(event);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveBehaviorEvents(events) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['behaviorEvents'], 'readwrite');
    const store = transaction.objectStore('behaviorEvents');

    return Promise.all(
      events.map(
        event =>
          new Promise((resolve, reject) => {
            const request = store.add(event);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          })
      )
    );
  }

  async getSessionEvents(sessionId) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['behaviorEvents'], 'readonly');
    const store = transaction.objectStore('behaviorEvents');
    const index = store.index('sessionId');

    return new Promise((resolve, reject) => {
      const request = index.getAll(sessionId);
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async getEventsByType(sessionId, eventType) {
    const events = await this.getSessionEvents(sessionId);
    return events.filter(e => e.type === eventType);
  }

  async getEventsBySeverity(sessionId, severity) {
    const events = await this.getSessionEvents(sessionId);
    return events.filter(e => e.severity === severity);
  }

  async getEventsInTimeRange(sessionId, startTime, endTime) {
    const events = await this.getSessionEvents(sessionId);
    return events.filter(e => e.timestamp >= startTime && e.timestamp <= endTime);
  }

  async getAllBehaviorEvents(limit = 1000) {
    await this.ensureDbReady();
    const transaction = this.db.transaction(['behaviorEvents'], 'readonly');
    const store = transaction.objectStore('behaviorEvents');
    const index = store.index('timestamp');

    return new Promise((resolve, reject) => {
      const request = index.openCursor(null, 'prev');
      const events = [];

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && events.length < limit) {
          events.push(cursor.value);
          cursor.continue();
        } else {
          resolve(events);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  async clearSessionEvents(sessionId) {
    await this.ensureDbReady();
    const events = await this.getSessionEvents(sessionId);
    const transaction = this.db.transaction(['behaviorEvents'], 'readwrite');
    const store = transaction.objectStore('behaviorEvents');

    return Promise.all(
      events.map(
        event =>
          new Promise((resolve, reject) => {
            const request = store.delete(event.id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
          })
      )
    );
  }

  async exportSessionEvents(sessionId) {
    const events = await this.getSessionEvents(sessionId);
    return {
      sessionId,
      exportTime: new Date().toISOString(),
      eventCount: events.length,
      events,
    };
  }
}

// ============= REPORT GENERATOR =============

export class ReportGenerator {
  generateComprehensiveReport(sessionData, metrics) {
    const doc = new jsPDF();
    let yPos = 10;

    // HEADER
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 25, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('AI SMART CLASSROOM REPORT v2.0', 15, 18);
    doc.setFontSize(10);
    doc.setTextColor(200, 200, 200);
    doc.text('Comprehensive Engagement & Behavioral Analysis', 15, 23);

    yPos = 35;

    // EXECUTIVE SUMMARY
    this.addSection(doc, yPos, 'Executive Summary');
    yPos += 8;

    const duration = sessionData.duration || 0;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(`Session Duration: ${minutes}m ${seconds}s`, 20, yPos);
    yPos += 6;
    doc.text(`Session Date: ${new Date().toLocaleDateString()}`, 20, yPos);
    yPos += 6;
    doc.text(`Overall Engagement Score: ${sessionData.engagementScore?.toFixed(1) || 0}/100`, 20, yPos);
    yPos += 12;

    // MONITORING METRICS
    this.addSection(doc, yPos, 'Monitoring Metrics');
    yPos += 8;

    const metricsTable = [
      ['Metric', 'Count', 'Status'],
      ['Focus Events', metrics.focusCount, 'OK'],
      ['Sleep Events', metrics.sleepCount, metrics.sleepCount > 5 ? 'WARN' : 'OK'],
      ['Multiple Persons', metrics.multiplePersonCount, metrics.multiplePersonCount > 0 ? 'WARN' : 'OK'],
      ['Stress Detected', metrics.stressDetected || 0, metrics.stressDetected > 3 ? 'HIGH' : 'OK'],
      ['Confusion Detected', metrics.confusionDetected || 0, metrics.confusionDetected > 2 ? 'WARN' : 'OK'],
      ['Frustration Detected', metrics.frustrationDetected || 0, 'WARN']
    ];

    this.drawTable(doc, metricsTable, 20, yPos);
    yPos += 50;

    // BEHAVIORAL ANALYSIS
    this.addSection(doc, yPos, 'Behavioral Analysis');
    yPos += 8;

    doc.setFontSize(10);
    if (metrics.stressDetected > 3) {
      doc.text('- High stress indicators - Student may need support', 20, yPos);
      yPos += 6;
    }
    if (metrics.confusionDetected > 2) {
      doc.text('- Confusion patterns detected - Content needs clarification', 20, yPos);
      yPos += 6;
    }
    if (metrics.frustrationDetected > 0) {
      doc.text('- Frustration detected - Consider alternative teaching approach', 20, yPos);
      yPos += 6;
    }
    if (metrics.confidenceScore !== undefined) {
      doc.text(`- Confidence estimations logged: ${metrics.confidenceScore} events.`, 20, yPos);
      yPos += 6;
    }

    yPos += 10;

    // HEAD POSE & NECK MOVEMENT
    this.addSection(doc, yPos, 'Head Pose and Movement Analysis');
    yPos += 8;

    let headRight = 0, headLeft = 0, headUp = 0, headDown = 0, headCenter = 0;
    if (metrics.headPoseAngles && metrics.headPoseAngles.length > 0) {
       metrics.headPoseAngles.forEach(pose => {
           if (pose.direction === 'Right') headRight++;
           else if (pose.direction === 'Left') headLeft++;
           else if (pose.direction === 'Up') headUp++;
           else if (pose.direction === 'Down') headDown++;
           else headCenter++;
       });
       const totalHead = metrics.headPoseAngles.length;
      doc.text(`Center: ${Math.round(headCenter/totalHead * 100)}% | Right: ${Math.round(headRight/totalHead * 100)}% | Left: ${Math.round(headLeft/totalHead * 100)}%`, 20, yPos);
       yPos += 6;
      doc.text(`Up: ${Math.round(headUp/totalHead * 100)}% | Down: ${Math.round(headDown/totalHead * 100)}%`, 20, yPos);
       yPos += 6;
    } else {
      doc.text('Head pose tracking inactive.', 20, yPos);
       yPos += 6;
    }
    yPos += 5;

    // EYE GAZE TRACKING
    this.addSection(doc, yPos, 'Eye Gaze and Focus Tracking');
    yPos += 8;

    let onScreenCount = 0;
    if (metrics.eyeGazeDirection && metrics.eyeGazeDirection.length > 0) {
       metrics.eyeGazeDirection.forEach(gaze => {
           if (gaze.onScreen) onScreenCount++;
       });
       const totalGaze = metrics.eyeGazeDirection.length;
       const onScreenPct = Math.round((onScreenCount / totalGaze) * 100);
      doc.text(`Screen Watching: ${onScreenPct}% of time`, 20, yPos);
       yPos += 6;
      doc.text(`Away from screen: ${100 - onScreenPct}% of time`, 20, yPos);
       yPos += 6;
    } else {
      doc.text('Eye gaze tracking inactive.', 20, yPos);
       yPos += 6;
    }

    yPos += 10;

    // ATTENTION ANALYSIS
    this.addSection(doc, yPos, 'Smart Attention System');
    yPos += 8;

    const stats = metrics.attentionStats || { focusPercentage: 0, distractionFrequency: 0 };
    doc.text(`Attention Span: ${stats.focusPercentage}% of session`, 20, yPos);
    yPos += 6;
    doc.text(`Distraction Frequency Analysis: ${stats.distractionFrequency || 0} events`, 20, yPos);
    yPos += 12;

    // AI INSIGHTS
    this.addSection(doc, yPos, 'AI Generated Insights and Recommendations');
    yPos += 8;

    const focusPercentage = metrics.totalDetectionFrames > 0
      ? (metrics.focusCount / metrics.totalDetectionFrames) * 100
      : 0;

    const insights = [];
    if (focusPercentage > 80) insights.push('Excellent focus - Student highly engaged');
    if (focusPercentage > 60 && focusPercentage <= 80) insights.push('Moderate attention - Some distractions present');
    if (focusPercentage <= 60) insights.push('Low focus - Significant distraction issues');
    if (metrics.sleepCount > 5) insights.push('High drowsiness - Recommend break');
    if (metrics.stressDetected > 0) insights.push('Stress indicators - Check student wellbeing');

    insights.forEach(insight => {
      doc.text(insight, 20, yPos);
      yPos += 6;
    });

    yPos += 10;

    // ALERT SUMMARY
    this.addSection(doc, yPos, 'Alert Summary');
    yPos += 8;

    const alerts = metrics.alerts || [];
    if (alerts.length === 0) {
      doc.text('No active alerts during this session.', 20, yPos);
      yPos += 6;
    } else {
      alerts.forEach(alert => {
        const alertLabel = alert.type || 'ALERT';
        const alertText = alert.message || alert.msg || 'No details available';
        doc.text(`- [${alertLabel}] ${alertText}`, 20, yPos);
        yPos += 6;
      });
    }

    yPos += 6;

    // FOOTER
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Report Generated: ${new Date().toLocaleString()}`, 15, doc.internal.pageSize.height - 10);
    doc.text('AI Smart Classroom System v2.0 | Professional Monitoring', 15, doc.internal.pageSize.height - 5);

    return doc;
  }

  addSection(doc, y, title) {
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(title, 15, y);
    doc.setDrawColor(100, 100, 100);
    doc.line(15, y + 2, 195, y + 2);
  }

  drawTable(doc, data, x, y) {
    const colWidth = 55;
    const rowHeight = 6;

    doc.setFillColor(15, 23, 42);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);

    data[0].forEach((header, i) => {
      doc.text(header, x + i * colWidth + 2, y + 4);
    });

    y += rowHeight;

    doc.setTextColor(0, 0, 0);
    data.slice(1).forEach((row, rowIdx) => {
      if (rowIdx % 2 === 0) {
        doc.setFillColor(240, 240, 240);
        doc.rect(x - 5, y - 2, 175, rowHeight, 'F');
      }

      row.forEach((cell, i) => {
        doc.text(cell.toString(), x + i * colWidth + 2, y + 4);
      });

      y += rowHeight;
    });
  }

  save() {
    return this.doc = this.doc || new jsPDF();
  }
}

export { EyeTrackingService, HeadPoseService, BehaviorEventLogger };
