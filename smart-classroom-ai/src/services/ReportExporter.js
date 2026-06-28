/**
 * Report Exporter - Utility to generate and download classroom reports
 * Integrates with ReportGenerator to create PDF files
 */

import { ReportGenerator } from './ReportGenerator.js';

export class ReportExporter {
  /**
   * Generate and download a report with monitoring data
   */
  static generateAndDownload(sessionData = {}, monitoringMetrics = [], filename = null) {
    const generator = new ReportGenerator();
    
    // Generate PDF
    const doc = generator.generateReport(sessionData, monitoringMetrics);
    
    // Download
    const reportName = filename || `classroom-report-${new Date().toISOString().slice(0, 10)}.pdf`;
    generator.downloadReport(doc, reportName);
    
    return { success: true, filename: reportName };
  }

  /**
   * Generate report as blob (for upload/storage)
   */
  static generateAsBlob(sessionData = {}, monitoringMetrics = []) {
    const generator = new ReportGenerator();
    const doc = generator.generateReport(sessionData, monitoringMetrics);
    return generator.getPdfBlob(doc);
  }

  /**
   * Generate report as data URL (for preview/display)
   */
  static generateAsDataUrl(sessionData = {}, monitoringMetrics = []) {
    const generator = new ReportGenerator();
    const doc = generator.generateReport(sessionData, monitoringMetrics);
    return generator.getPdfDataUrl(doc);
  }

  /**
   * Generate report matching the reference image with sample data
   */
  static generateSampleReport() {
    const sampleData = {
      duration: '12m 58s',
      date: new Date('2026-05-30'),
      engagementScore: 100.0,
      narrative: `During the monitored interval, the classroom demonstrated exemplary focus levels, 
        maintaining an optimal engagement score throughout the pedagogical delivery. AI behavioral modeling 
        indicates a highly receptive learning environment with minimal involuntary cognitive shifts. Peripheral 
        distractions were statistically insignificant, and peer-to-peer interactions remained strictly within 
        academic parameters. The baseline emotional state suggests high confidence and low cognitive load across 
        the student cohort.`,
    };

    const sampleMetrics = [
      { label: 'Focus Events', value: 256, status: 'OK' },
      { label: 'Sleep Events', value: 1, status: 'OK' },
      { label: 'Multiple Persons Detected', value: 1, status: 'WARN' },
      { label: 'Stress Detected', value: 0, status: 'OK' },
      { label: 'Confusion Detected', value: 0, status: 'OK' },
      { label: 'Frustration Detected', value: 0, status: 'WARN' },
    ];

    const reportId = `EDU-2026-0530-01`;
    const options = { reportId, generatedDate: new Date('2026-05-30T10:28:00') };

    return this.generateAndDownload(sampleData, sampleMetrics, 'classroom-report-sample.pdf');
  }

  /**
   * Generate comprehensive report with all sections
   */
  static generateComprehensive(sessionData = {}, sessionMetrics = {}, eventLogger = null) {
    const generator = new ReportGenerator();
    const doc = generator.generateComprehensiveReport(sessionData, sessionMetrics, eventLogger);
    return { doc, generator };
  }

  /**
   * Get report preview (for UI display)
   */
  static async getReportPreview(sessionData = {}, monitoringMetrics = []) {
    const dataUrl = this.generateAsDataUrl(sessionData, monitoringMetrics);
    return dataUrl;
  }

  /**
   * Create report from event logger data
   */
  static createFromEventLogger(eventLogger, sessionInfo = {}) {
    // Extract metrics from event logger
    const metrics = {
      focusEvents: eventLogger.getEventsByType('FOCUS_LOST')?.length || 0,
      sleepEvents: eventLogger.getEventsByType('SLEEP_DETECTED')?.length || 0,
      stressEvents: eventLogger.getEventsByType('STRESS_SPIKE')?.length || 0,
      confusionEvents: eventLogger.getEventsByType('CONFUSION_SPIKE')?.length || 0,
    };

    // Convert to monitoring format
    const monitoringMetrics = [
      { label: 'Focus Events', value: metrics.focusEvents, status: 'OK' },
      { label: 'Sleep Events', value: metrics.sleepEvents, status: metrics.sleepEvents > 2 ? 'WARN' : 'OK' },
      { label: 'Stress Detected', value: metrics.stressEvents, status: metrics.stressEvents > 0 ? 'WARN' : 'OK' },
      { label: 'Confusion Detected', value: metrics.confusionEvents, status: metrics.confusionEvents > 0 ? 'WARN' : 'OK' },
    ];

    return this.generateAndDownload(sessionInfo, monitoringMetrics);
  }
}

/**
 * Quick export function for convenience
 */
export function generateReport(sessionData = {}, metrics = [], filename = null) {
  return ReportExporter.generateAndDownload(sessionData, metrics, filename);
}

/**
 * Generate and get as blob
 */
export function generateReportBlob(sessionData = {}, metrics = []) {
  return ReportExporter.generateAsBlob(sessionData, metrics);
}

/**
 * Generate sample report for testing
 */
export function generateSampleReport() {
  return ReportExporter.generateSampleReport();
}

export default ReportExporter;
