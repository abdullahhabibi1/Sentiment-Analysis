/**
 * Session Report Manager
 * Manages report generation for completed monitoring sessions
 * Integrates with SessionTracker
 */

import { ReportGenerator } from './ReportGenerator.js';
import { ReportExporter } from './ReportExporter.js';

export class SessionReportManager {
  constructor(sessionTracker) {
    this.sessionTracker = sessionTracker;
    this.reportGenerator = new ReportGenerator();
    this.lastGeneratedReport = null;
  }

  /**
   * Generate report from tracked session data
   */
  async generateSessionReport() {
    if (!this.sessionTracker.isSessionActive()) {
      console.log('[SessionReportManager] Generating report for completed session...');
      
      const sessionData = this.sessionTracker.getReportData();
      const metrics = this.sessionTracker.getReportMetrics();

      if (!sessionData) {
        console.error('[SessionReportManager] No session data available');
        return null;
      }

      // Generate the report
      const doc = this.reportGenerator.generateReport(sessionData, metrics);
      this.lastGeneratedReport = doc;

      console.log('[SessionReportManager] Report generated successfully');
      return doc;
    } else {
      console.warn('[SessionReportManager] Cannot generate report while monitoring is active');
      return null;
    }
  }

  /**
   * Download report with custom filename
   */
  downloadReport(filename = null) {
    if (!this.lastGeneratedReport) {
      const doc = this.generateSessionReport();
      if (!doc) return false;
      this.lastGeneratedReport = doc;
    }

    const reportName = filename || `classroom-report-${new Date().toISOString().slice(0, 10)}.pdf`;
    this.reportGenerator.downloadReport(this.lastGeneratedReport, reportName);
    return true;
  }

  /**
   * Get report as blob
   */
  getReportAsBlob() {
    if (!this.lastGeneratedReport) {
      this.lastGeneratedReport = this.generateSessionReport();
    }

    if (!this.lastGeneratedReport) return null;
    return this.reportGenerator.getPdfBlob(this.lastGeneratedReport);
  }

  /**
   * Get report as data URL (for preview)
   */
  getReportAsDataUrl() {
    if (!this.lastGeneratedReport) {
      this.lastGeneratedReport = this.generateSessionReport();
    }

    if (!this.lastGeneratedReport) return null;
    return this.reportGenerator.getPdfDataUrl(this.lastGeneratedReport);
  }

  /**
   * Export report and session data
   */
  async exportSessionData(format = 'pdf') {
    const sessionData = this.sessionTracker.getSessionMetadata();
    
    if (!sessionData) {
      console.error('[SessionReportManager] No session data to export');
      return null;
    }

    const timestamp = new Date().toISOString().split('T')[0];

    switch (format.toLowerCase()) {
      case 'pdf':
        const doc = await this.generateSessionReport();
        if (doc) {
          this.reportGenerator.downloadReport(doc, `classroom-report-${timestamp}.pdf`);
        }
        break;

      case 'json':
        const jsonBlob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
        this.downloadBlob(jsonBlob, `session-data-${timestamp}.json`);
        break;

      case 'both':
        // Generate PDF
        const pdfDoc = await this.generateSessionReport();
        if (pdfDoc) {
          this.reportGenerator.downloadReport(pdfDoc, `classroom-report-${timestamp}.pdf`);
        }
        // Generate JSON
        const jsonData = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
        setTimeout(() => this.downloadBlob(jsonData, `session-data-${timestamp}.json`), 500);
        break;

      default:
        console.error('[SessionReportManager] Unknown format:', format);
        return null;
    }

    return true;
  }

  /**
   * Helper to download blob
   */
  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Get formatted session summary
   */
  getSessionSummary() {
    const data = this.sessionTracker.getSessionMetadata();
    if (!data) return null;

    return {
      sessionId: data.sessionId,
      started: data.startTime,
      ended: data.endTime,
      duration: this.sessionTracker.formatDuration(data.duration),
      metrics: data.metrics,
    };
  }

  /**
   * Check if report is ready
   */
  isReportReady() {
    return !this.sessionTracker.isSessionActive() && this.lastGeneratedReport !== null;
  }
}

export default SessionReportManager;
