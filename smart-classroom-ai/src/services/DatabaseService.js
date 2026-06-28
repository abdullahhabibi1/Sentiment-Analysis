/**
 * Database Service - IndexedDB for persistent storage
 */

export class DatabaseService {
  constructor() {
    this.db = null;
    this.dbName = 'SmartClassroomDB';
    this.version = 1;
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

        // Sessions Store
        if (!db.objectStoreNames.contains('sessions')) {
          const sessionStore = db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
          sessionStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Student Profiles
        if (!db.objectStoreNames.contains('students')) {
          const studentStore = db.createObjectStore('students', { keyPath: 'id', autoIncrement: true });
          studentStore.createIndex('name', 'name', { unique: false });
        }

        // Metrics/Frame Data
        if (!db.objectStoreNames.contains('frames')) {
          const frameStore = db.createObjectStore('frames', { keyPath: 'id', autoIncrement: true });
          frameStore.createIndex('sessionId', 'sessionId', { unique: false });
          frameStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Daily Reports
        if (!db.objectStoreNames.contains('reports')) {
          const reportStore = db.createObjectStore('reports', { keyPath: 'id', autoIncrement: true });
          reportStore.createIndex('date', 'date', { unique: false });
        }

        // Alerts
        if (!db.objectStoreNames.contains('alerts')) {
          const alertStore = db.createObjectStore('alerts', { keyPath: 'id', autoIncrement: true });
          alertStore.createIndex('sessionId', 'sessionId', { unique: false });
        }
      };
    });
  }

  // SESSION MANAGEMENT
  async saveSession(sessionData) {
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

  async getSessions(limit = 100) {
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

  // FRAME DATA STORAGE
  async saveFrameMetrics(sessionId, frameData) {
    const transaction = this.db.transaction(['frames'], 'readwrite');
    const store = transaction.objectStore('frames');

    const frame = {
      sessionId,
      ...frameData,
      timestamp: Date.now()
    };

    return new Promise((resolve, reject) => {
      const request = store.add(frame);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getSessionFrames(sessionId) {
    const transaction = this.db.transaction(['frames'], 'readonly');
    const store = transaction.objectStore('frames');
    const index = store.index('sessionId');

    return new Promise((resolve, reject) => {
      const request = index.getAll(sessionId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // STUDENT PROFILES
  async saveStudent(studentData) {
    const transaction = this.db.transaction(['students'], 'readwrite');
    const store = transaction.objectStore('students');

    return new Promise((resolve, reject) => {
      const request = store.add(studentData);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getStudents() {
    const transaction = this.db.transaction(['students'], 'readonly');
    const store = transaction.objectStore('students');

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // REPORTS
  async saveReport(reportData) {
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

  async getReports(date) {
    const transaction = this.db.transaction(['reports'], 'readonly');
    const store = transaction.objectStore('reports');
    const index = store.index('date');

    return new Promise((resolve, reject) => {
      const request = index.getAll(date);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ALERTS
  async saveAlert(sessionId, alertData) {
    const transaction = this.db.transaction(['alerts'], 'readwrite');
    const store = transaction.objectStore('alerts');

    const alert = {
      sessionId,
      ...alertData,
      timestamp: Date.now()
    };

    return new Promise((resolve, reject) => {
      const request = store.add(alert);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getSessionAlerts(sessionId) {
    const transaction = this.db.transaction(['alerts'], 'readonly');
    const store = transaction.objectStore('alerts');
    const index = store.index('sessionId');

    return new Promise((resolve, reject) => {
      const request = index.getAll(sessionId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ANALYTICS
  async getDailyAnalytics(date) {
    const sessions = await this.getSessions(1000);
    const daysSessions = sessions.filter(s => s.date === date);

    if (daysSessions.length === 0) return null;

    const avgEngagement = (daysSessions.reduce((sum, s) => sum + (s.engagementScore || 0), 0) / daysSessions.length).toFixed(1);
    const totalFocusEvents = daysSessions.reduce((sum, s) => sum + (s.focusCount || 0), 0);
    const totalSleepEvents = daysSessions.reduce((sum, s) => sum + (s.sleepCount || 0), 0);

    return {
      date,
      sessions: daysSessions.length,
      avgEngagement,
      totalFocusEvents,
      totalSleepEvents,
      sessionData: daysSessions
    };
  }

  async getWeeklyAnalytics() {
    const sessions = await this.getSessions(1000);
    const weekData = {};

    sessions.forEach(session => {
      const date = session.date;
      if (!weekData[date]) {
        weekData[date] = {
          date,
          sessions: 0,
          avgEngagement: 0,
          focusEvents: 0,
          sleepEvents: 0
        };
      }
      weekData[date].sessions++;
      weekData[date].avgEngagement += session.engagementScore || 0;
      weekData[date].focusEvents += session.focusCount || 0;
      weekData[date].sleepEvents += session.sleepCount || 0;
    });

    return Object.values(weekData).map(day => ({
      ...day,
      avgEngagement: (day.avgEngagement / day.sessions).toFixed(1)
    }));
  }

  // CLEANUP
  async clearOldSessions(daysToKeep = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const sessions = await this.getSessions(10000);
    const oldSessions = sessions.filter(s => new Date(s.timestamp) < cutoffDate);

    const transaction = this.db.transaction(['sessions', 'frames', 'alerts'], 'readwrite');
    
    oldSessions.forEach(session => {
      transaction.objectStore('sessions').delete(session.id);
      transaction.objectStore('frames').delete(session.id);
      transaction.objectStore('alerts').delete(session.id);
    });

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(oldSessions.length);
      transaction.onerror = () => reject(transaction.error);
    });
  }
}
