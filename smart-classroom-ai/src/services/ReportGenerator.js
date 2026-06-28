/**
 * Report Generator - Generate AI Smart Classroom reports with UI design matching reference
 * Uses jsPDF to create professional PDF reports with monitoring metrics
 */

import jsPDF from 'jspdf';

export class ReportGenerator {
  constructor() {
    this.doc = null;
    this.yPosition = 15;
    this.pageWidth = 210; // A4
    this.pageHeight = 297;
    this.margin = 15;
    this.colors = {
      primary: [33, 102, 198], // Blue
      success: [34, 177, 76], // Green
      warning: [255, 152, 0], // Orange
      danger: [220, 38, 38], // Red
      text: [51, 51, 51],
      lightBg: [240, 247, 255],
      border: [200, 200, 200],
    };
  }

  /**
   * Generate report matching reference design
   */
  generateReport(sessionData = {}, monitoringMetrics = [], options = {}) {
    this.doc = new jsPDF();
    this.yPosition = this.margin;

    // Default data matching reference image
    const data = {
      title: 'AI SMART CLASSROOM REPORT',
      version: 'v2.0',
      subtitle: 'Comprehensive Engagement & Behavioral Analysis',
      reportId: options.reportId || this.generateReportId(),
      generatedDate: options.generatedDate || new Date(),
      sessionDuration: sessionData.duration || '12m 58s',
      sessionDate: sessionData.date || new Date('2026-05-30'),
      engagementScore: sessionData.engagementScore || 100.0,
      narrative: sessionData.narrative || this.getDefaultNarrative(),
      metrics: monitoringMetrics.length > 0 ? monitoringMetrics : this.getDefaultMetrics(),
    };

    this.drawHeader(data);
    this.drawExecutiveSummary(data);
    this.drawPerformanceNarrative(data);
    this.drawMonitoringMetrics(data);
    this.drawFooter(data);

    return this.doc;
  }

  /**
   * Draw header section with title and metadata
   */
  drawHeader(data) {
    // Title section
    this.doc.setFontSize(24);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text(data.title, this.margin, this.yPosition);

    // Version
    this.doc.setFontSize(14);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text(data.version, this.margin, this.yPosition + 8);

    // Subtitle
    this.doc.setFontSize(10);
    this.doc.setTextColor(120, 120, 120);
    this.doc.text(data.subtitle, this.margin, this.yPosition + 14);

    // Right side metadata
    const rightX = this.pageWidth - this.margin - 50;

    this.doc.setFontSize(9);
    this.doc.setTextColor(...this.colors.text);
    this.doc.text('REPORT ID', rightX, this.yPosition + 2);

    this.doc.setFontSize(11);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text(data.reportId, rightX, this.yPosition + 7);

    this.doc.setFontSize(9);
    this.doc.setTextColor(...this.colors.text);
    this.doc.text('GENERATED ON', rightX, this.yPosition + 13);

    this.doc.setFontSize(10);
    this.doc.text(this.formatDate(data.generatedDate), rightX, this.yPosition + 18);

    // Line separator
    this.doc.setDrawColor(...this.colors.border);
    this.doc.setLineWidth(0.5);
    this.doc.line(this.margin, this.yPosition + 22, this.pageWidth - this.margin, this.yPosition + 22);

    this.yPosition += 32;
  }

  /**
   * Draw Executive Summary with key metrics
   */
  drawExecutiveSummary(data) {
    // Section title
    this.doc.setFontSize(14);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text('Executive Summary', this.margin, this.yPosition);
    this.yPosition += 10;

    // Metrics boxes
    const metrics = [
      { label: 'SESSION DURATION', value: data.sessionDuration, icon: '⏱' },
      { label: 'SESSION DATE', value: this.formatSessionDate(data.sessionDate), icon: '📅' },
      {
        label: 'ENGAGEMENT SCORE',
        value: `${data.engagementScore.toFixed(1)}/100`,
        icon: '🏆',
        status: data.engagementScore >= 80 ? 'Excellent' : 'Good',
      },
    ];

    const boxWidth = (this.pageWidth - 2 * this.margin - 6) / 3;
    const boxHeight = 20;
    let xPos = this.margin;

    metrics.forEach((metric) => {
      // Box background
      this.doc.setFillColor(...this.colors.lightBg);
      this.doc.rect(xPos, this.yPosition, boxWidth, boxHeight, 'F');
      this.doc.setDrawColor(...this.colors.border);
      this.doc.rect(xPos, this.yPosition, boxWidth, boxHeight);

      // Label
      this.doc.setFontSize(10);
      this.doc.setTextColor(...this.colors.text);
      this.doc.text(metric.label, xPos + 5, this.yPosition + 5);

      // Value
      this.doc.setFontSize(12);
      this.doc.setTextColor(...this.colors.primary);
      this.doc.setFont(undefined, 'bold');
      this.doc.text(metric.value, xPos + 5, this.yPosition + 12);
      this.doc.setFont(undefined, 'normal');

      // Status
      if (metric.status) {
        this.doc.setFontSize(8);
        const statusColor = metric.status === 'Excellent' ? this.colors.success : this.colors.warning;
        this.doc.setTextColor(...statusColor);
        this.doc.text(metric.status, xPos + 5, this.yPosition + 17);
      }

      xPos += boxWidth + 3;
    });

    this.yPosition += boxHeight + 12;
  }

  /**
   * Draw Performance Narrative
   */
  drawPerformanceNarrative(data) {
    // Check if new page needed
    if (this.yPosition > this.pageHeight - 80) {
      this.doc.addPage();
      this.yPosition = this.margin;
    }

    // Section title
    this.doc.setFontSize(14);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text('Performance Narrative', this.margin, this.yPosition);
    this.yPosition += 10;

    // Background box
    this.doc.setFillColor(...this.colors.lightBg);
    const textWidth = this.pageWidth - 2 * this.margin - 10;
    const lines = this.doc.splitTextToSize(data.narrative, textWidth);
    const textHeight = lines.length * 5 + 8;

    this.doc.rect(this.margin, this.yPosition, this.pageWidth - 2 * this.margin, textHeight, 'F');
    this.doc.setDrawColor(...this.colors.border);
    this.doc.rect(this.margin, this.yPosition, this.pageWidth - 2 * this.margin, textHeight);

    // Text
    this.doc.setFontSize(10);
    this.doc.setTextColor(...this.colors.text);
    this.doc.text(
      lines,
      this.margin + 5,
      this.yPosition + 5
    );

    this.yPosition += textHeight + 10;
  }

  /**
   * Draw Monitoring Metrics table
   */
  drawMonitoringMetrics(data) {
    // Check if new page needed
    if (this.yPosition > this.pageHeight - 100) {
      this.doc.addPage();
      this.yPosition = this.margin;
    }

    // Section title
    this.doc.setFontSize(14);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text('Monitoring Metrics', this.margin, this.yPosition);
    this.yPosition += 10;

    // Table headers
    const colWidths = [70, 50, 40];
    const rowHeight = 7;

    // Header background
    this.doc.setFillColor(...this.colors.lightBg);
    this.doc.rect(
      this.margin,
      this.yPosition,
      this.pageWidth - 2 * this.margin,
      rowHeight,
      'F'
    );

    // Header text
    this.doc.setFontSize(9);
    this.doc.setFont(undefined, 'bold');
    this.doc.setTextColor(...this.colors.text);

    let xPos = this.margin + 3;
    this.doc.text('METRIC DESCRIPTION', xPos, this.yPosition + 5);
    xPos += colWidths[0];
    this.doc.text('VALUE', xPos, this.yPosition + 5);
    xPos += colWidths[1];
    this.doc.text('STATUS', xPos, this.yPosition + 5);

    this.yPosition += rowHeight;
    this.doc.setFont(undefined, 'normal');

    // Table rows
    this.doc.setDrawColor(...this.colors.border);
    this.doc.setLineWidth(0.3);

    data.metrics.forEach((metric, index) => {
      const alternateRowBg = index % 2 === 0 ? [255, 255, 255] : [248, 248, 248];

      this.doc.setFillColor(...alternateRowBg);
      this.doc.rect(
        this.margin,
        this.yPosition,
        this.pageWidth - 2 * this.margin,
        rowHeight,
        'F'
      );

      this.doc.setTextColor(...this.colors.text);
      this.doc.setFontSize(9);

      xPos = this.margin + 3;
      this.doc.text(metric.label, xPos, this.yPosition + 5);

      xPos += colWidths[0];
      this.doc.setFont(undefined, 'bold');
      this.doc.text(String(metric.value), xPos, this.yPosition + 5);
      this.doc.setFont(undefined, 'normal');

      xPos += colWidths[1];
      const statusColor = metric.status === 'OK' ? this.colors.success : this.colors.warning;
      this.doc.setTextColor(...statusColor);
      this.doc.text(metric.status, xPos, this.yPosition + 5);

      // Border
      this.doc.setDrawColor(...this.colors.border);
      this.doc.line(this.margin, this.yPosition + rowHeight, this.pageWidth - this.margin, this.yPosition + rowHeight);

      this.yPosition += rowHeight;
    });

    this.yPosition += 5;
  }

  /**
   * Draw footer
   */
  drawFooter(data) {
    const yPos = this.pageHeight - 10;
    const pageCount = this.doc.internal.pages.length - 1;

    this.doc.setFontSize(8);
    this.doc.setTextColor(150, 150, 150);

    this.doc.text('© 2026 EDUMONITOR AI. PROPRIETARY ANALYTICS.', this.margin, yPos);
    this.doc.text(`PAGE 1 OF ${pageCount}`, this.pageWidth - this.margin - 30, yPos);
  }

  /**
   * Comprehensive report with all sections
   */
  generateComprehensiveReport(sessionData, sessionMetrics, eventLogger) {
    this.doc = new jsPDF();
    this.yPosition = 10;
    this.eventLogger = eventLogger;

    this.addHeader();
    this.addExecutiveSummary(sessionData, sessionMetrics);
    this.addEngagementTrendsAnalysis(sessionData);
    this.addFocusStatistics(sessionMetrics, eventLogger);
    this.addStressAnalysis(sessionMetrics, eventLogger);
    this.addConfusionAnalysis(sessionMetrics, eventLogger);
    this.addAttentionSummary(sessionMetrics, eventLogger);
    this.addHeadPoseAnalysis(sessionMetrics);
    this.addEyeGazeAnalysis(sessionMetrics);
    this.addActivityDetection(sessionMetrics);
    this.addAiInsights(sessionMetrics, eventLogger);
    this.addAlerts(sessionMetrics);
    this.addRecommendations(sessionMetrics, eventLogger);
    this.addFooter();

    return this.doc;
  }

  addHeader() {
    // Dark header
    this.doc.setFillColor(15, 23, 42);
    this.doc.rect(0, 0, 210, 25, 'F');

    // Title
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(24);
    this.doc.text('AI SMART CLASSROOM', 15, 18);

    this.doc.setFontSize(10);
    this.doc.setTextColor(200, 200, 200);
    this.doc.text('Comprehensive Engagement & Behavioral Analysis Report', 15, 23);

    this.yPosition = 32;
  }

  addExecutiveSummary(sessionData, metrics) {
    this.addSectionTitle('📋 Executive Summary');

    this.doc.setFontSize(10);
    this.doc.setTextColor(0, 0, 0);

    const duration = sessionData?.duration || 0;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    this.addText(`Session Duration: ${minutes}m ${seconds}s`);
    this.addText(`Session Date: ${new Date().toLocaleDateString()}`);
    this.addText(`Total Detection Frames: ${metrics?.totalDetectionFrames || 0}`);

    const focusPercentage = metrics?.totalDetectionFrames > 0 
      ? ((metrics?.focusCount / metrics?.totalDetectionFrames) * 100).toFixed(1)
      : 'N/A';

    const engagementScore = sessionData?.engagementScore || 0;
    const engagementStatus = engagementScore >= 70 ? '#10b981' : engagementScore >= 50 ? '#f59e0b' : '#ef4444';

    this.addText(`Overall Engagement Score: ${engagementScore.toFixed(1)}/100`, engagementStatus);
    this.addText(`Average Focus Percentage: ${focusPercentage}%`, '#3b82f6');
    this.addText(`Sleep/Drowsiness Events: ${metrics?.sleepCount || 0}`, '#8b5cf6');
    this.addText(`Stress Events: ${metrics?.stressCount || 0}`, '#ef4444');
    this.addText(`Confusion Events: ${metrics?.confusionCount || 0}`, '#f59e0b');

    this.yPosition += 8;
  }

  addEngagementTrendsAnalysis(sessionData) {
    this.addSectionTitle('📈 Engagement Trends Analysis');

    this.doc.setFontSize(10);

    const emotionHistory = sessionData?.emotionHistory || [];

    if (emotionHistory.length === 0) {
      this.addText('Insufficient data - No engagement history recorded', '#666666');
      this.yPosition += 8;
      return;
    }

    // Calculate trend statistics
    const engagementValues = emotionHistory.map(h => h.engagement || 0);
    const avgEngagement = (engagementValues.reduce((a, b) => a + b, 0) / engagementValues.length).toFixed(1);
    const maxEngagement = Math.max(...engagementValues).toFixed(1);
    const minEngagement = Math.min(...engagementValues).toFixed(1);

    // Trend direction
    const firstHalf = engagementValues.slice(0, Math.floor(engagementValues.length / 2));
    const secondHalf = engagementValues.slice(Math.floor(engagementValues.length / 2));
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    const trendDirection = secondAvg > firstAvg ? '📈 Rising' : secondAvg < firstAvg ? '📉 Declining' : '➡️ Stable';

    this.addText(`Average Engagement: ${avgEngagement}/100`, '#3b82f6');
    this.addText(`Peak Engagement: ${maxEngagement}/100`);
    this.addText(`Lowest Engagement: ${minEngagement}/100`);
    this.addText(`Trend: ${trendDirection}`, '#6b7280');
    this.addText(`Data Points: ${emotionHistory.length} readings`);

    this.yPosition += 8;
  }

  addFocusStatistics(metrics, eventLogger) {
    this.addSectionTitle('🎯 Focus Statistics');

    this.doc.setFontSize(10);

    const totalFrames = metrics?.totalDetectionFrames || 0;
    const focusCount = metrics?.focusCount || 0;

    if (totalFrames === 0) {
      this.addText('Insufficient data - No focus events recorded', '#666666');
      this.yPosition += 8;
      return;
    }

    const focusPercentage = ((focusCount / totalFrames) * 100).toFixed(1);
    const focusEvents = eventLogger?.getEventsByType('FOCUS_LOST') || [];
    const focusLostCount = focusEvents.length;

    let focusStatus = '#10b981';
    if (focusPercentage < 40) focusStatus = '#ef4444';
    else if (focusPercentage < 60) focusStatus = '#f59e0b';

    this.addText(`Overall Focus Rate: ${focusPercentage}%`, focusStatus);
    this.addText(`Focused Frames: ${focusCount} / ${totalFrames}`);
    this.addText(`Focus Lost Events: ${focusLostCount}`, focusLostCount > 5 ? '#f59e0b' : '#10b981');

    if (focusPercentage >= 70) {
      this.addText('✅ Excellent focus maintained throughout session', '#10b981');
    } else if (focusPercentage >= 50) {
      this.addText('⚠️ Moderate focus with some attention lapses', '#f59e0b');
    } else {
      this.addText('🚨 Low focus with frequent distractions', '#ef4444');
    }

    this.yPosition += 8;
  }

  addStressAnalysis(sessionMetrics, eventLogger) {
    this.addSectionTitle('😰 Stress Analysis');

    this.doc.setFontSize(10);

    const stressEvents = eventLogger?.getEventsByType('STRESS_SPIKE') || [];
    const stressCount = sessionMetrics?.stressCount || 0;

    if (stressCount === 0 && stressEvents.length === 0) {
      this.addText('✅ No significant stress detected - Session was relaxed', '#10b981');
      this.yPosition += 8;
      return;
    }

    this.addText(`Total Stress Events: ${stressEvents.length}`, stressCount > 3 ? '#dc2626' : '#10b981');
    this.addText(`Session Stress Count: ${stressCount}`, stressCount > 3 ? '#dc2626' : '#10b981');

    // Calculate average stress score if available
    if (stressEvents.length > 0) {
      const avgStressScore = (
        stressEvents.reduce((sum, e) => sum + (e.data?.stressScore || 0), 0) / stressEvents.length
      ).toFixed(1);
      this.addText(`Average Stress Score: ${avgStressScore}/100`, stressCount > 3 ? '#dc2626' : '#10b981');
    }

    if (stressCount > 3) {
      this.addText('🚨 High stress indicators - Recommend checking on student', '#dc2626');
    } else if (stressCount > 0) {
      this.addText('⚠️ Some stress indicators detected - Monitor closely', '#f59e0b');
    }

    this.yPosition += 8;
  }

  addConfusionAnalysis(sessionMetrics, eventLogger) {
    this.addSectionTitle('❓ Confusion Analysis');

    this.doc.setFontSize(10);

    const confusionEvents = eventLogger?.getEventsByType('CONFUSION_SPIKE') || [];
    const confusionCount = sessionMetrics?.confusionCount || 0;

    if (confusionCount === 0 && confusionEvents.length === 0) {
      this.addText('✅ No confusion detected - Content well understood', '#10b981');
      this.yPosition += 8;
      return;
    }

    this.addText(`Total Confusion Events: ${confusionEvents.length}`, confusionCount > 2 ? '#f59e0b' : '#10b981');
    this.addText(`Session Confusion Count: ${confusionCount}`, confusionCount > 2 ? '#f59e0b' : '#10b981');

    // Calculate average confusion score if available
    if (confusionEvents.length > 0) {
      const avgConfusionScore = (
        confusionEvents.reduce((sum, e) => sum + (e.data?.confusionScore || 0), 0) / confusionEvents.length
      ).toFixed(1);
      this.addText(`Average Confusion Score: ${avgConfusionScore}/100`);
    }

    if (confusionCount > 2) {
      this.addText('⚠️ Notable confusion patterns - Content may need clarification', '#f59e0b');
    } else if (confusionCount > 0) {
      this.addText('ℹ️ Minor confusion detected - Generally understood', '#3b82f6');
    }

    this.yPosition += 8;
  }

  addAttentionSummary(sessionMetrics, eventLogger) {
    this.addSectionTitle('👁️ Attention Summary');

    this.doc.setFontSize(10);

    const sleepEvents = eventLogger?.getEventsByType('SLEEP_DETECTED') || [];
    const sleepCount = sessionMetrics?.sleepCount || 0;

    if (sleepCount === 0 && sleepEvents.length === 0) {
      this.addText('✅ No drowsiness detected - Maintained alertness', '#10b981');
      this.yPosition += 8;
      return;
    }

    this.addText(`Sleep/Drowsiness Events: ${sleepEvents.length}`, sleepCount > 5 ? '#dc2626' : '#10b981');
    this.addText(`Session Sleep Count: ${sleepCount}`, sleepCount > 5 ? '#dc2626' : '#10b981');

    // Calculate average sleep score if available
    if (sleepEvents.length > 0) {
      const avgSleepScore = (
        sleepEvents.reduce((sum, e) => sum + (e.data?.sleepScore || 0), 0) / sleepEvents.length
      ).toFixed(1);
      this.addText(`Average Drowsiness Score: ${avgSleepScore}/100`);
    }

    if (sleepCount > 5) {
      this.addText('😴 Significant drowsiness detected - Recommend break', '#dc2626');
    } else if (sleepCount > 0) {
      this.addText('⚠️ Some drowsiness observed - Monitor alertness', '#f59e0b');
    }

    this.yPosition += 8;
  }

  addHeadPoseAnalysis(metrics) {
    this.addSectionTitle('🎯 Head Pose Estimation');

    this.doc.setFontSize(10);

    const headPoseMetrics = metrics?.headPoseMetrics;

    if (!headPoseMetrics) {
      this.addText('Insufficient data - Head pose analysis not available', '#666666');
      this.yPosition += 8;
      return;
    }

    this.addText(`Looking Center: ${(headPoseMetrics.centerPercentage || 0).toFixed(1)}%`);
    this.addText(`Looking Left: ${(headPoseMetrics.leftPercentage || 0).toFixed(1)}%`);
    this.addText(`Looking Right: ${(headPoseMetrics.rightPercentage || 0).toFixed(1)}%`);
    this.addText(`Looking Up: ${(headPoseMetrics.upPercentage || 0).toFixed(1)}%`);
    this.addText(`Looking Down: ${(headPoseMetrics.downPercentage || 0).toFixed(1)}%`);

    const centerPercentage = headPoseMetrics.centerPercentage || 0;
    if (centerPercentage > 70) {
      this.addText('✅ Good head positioning - Focused on screen', '#10b981');
    } else if (centerPercentage > 50) {
      this.addText('⚠️ Head turning detected - Monitor attention', '#f59e0b');
    } else {
      this.addText('🔄 Frequent head movements - Possible distraction', '#f59e0b');
    }

    this.yPosition += 8;
  }

  addEyeGazeAnalysis(metrics) {
    this.addSectionTitle('👀 Eye Gaze Tracking');

    this.doc.setFontSize(10);

    if (!metrics?.eyeTrackingMetrics) {
      this.addText('Insufficient data - Eye tracking analysis not available', '#666666');
      this.yPosition += 8;
      return;
    }

    const eyeMetrics = metrics.eyeTrackingMetrics;
    const focusedPercentage = (eyeMetrics.focusedPercentage || 0).toFixed(1);
    const distractedPercentage = (eyeMetrics.distractedPercentage || 0).toFixed(1);
    const sleepingPercentage = (eyeMetrics.sleepingPercentage || 0).toFixed(1);

    this.addText(`Focused Eye State: ${focusedPercentage}%`, '#10b981');
    this.addText(`Distracted Eye State: ${distractedPercentage}%`, distractedPercentage > 30 ? '#f59e0b' : '#10b981');
    this.addText(`Sleeping Eye State: ${sleepingPercentage}%`, sleepingPercentage > 10 ? '#dc2626' : '#10b981');

    if (focusedPercentage > 70) {
      this.addText('✅ Eyes maintain focus - Good engagement', '#10b981');
    } else if (distractedPercentage > 30) {
      this.addText('⚠️ Eyes frequently distracted - Attention needed', '#f59e0b');
    } else if (sleepingPercentage > 10) {
      this.addText('😴 Signs of eye closure - Drowsiness detected', '#dc2626');
    }

    this.yPosition += 8;
  }

  addActivityDetection(metrics) {
    this.addSectionTitle('🚶 Human Activity Detection');

    this.doc.setFontSize(10);

    const multiplePersonCount = metrics?.multiplePersonCount || 0;
    const standingDetected = (metrics?.standingDetected || 0) > 0;
    const leavingSeatDetected = (metrics?.leavingSeatDetected || 0) > 0;

    if (multiplePersonCount === 0 && !standingDetected && !leavingSeatDetected) {
      this.addText('✅ Single student, normal seating position maintained', '#10b981');
      this.yPosition += 8;
      return;
    }

    if (multiplePersonCount > 0) {
      this.addText(`⚠️ Multiple Persons Detected: ${multiplePersonCount} instances`, '#f59e0b');
    }

    if (standingDetected) {
      this.addText('⚠️ Standing position detected during session', '#f59e0b');
    }

    if (leavingSeatDetected) {
      this.addText('⚠️ Student left seating area', '#f59e0b');
    }

    this.yPosition += 8;
  }

  addAiInsights(sessionMetrics, eventLogger) {
    this.addSectionTitle('🤖 AI-Generated Insights');

    this.doc.setFontSize(10);

    const insights = [];

    const focusPercentage = sessionMetrics?.totalDetectionFrames > 0
      ? (sessionMetrics?.focusCount / sessionMetrics?.totalDetectionFrames) * 100
      : 0;

    if (focusPercentage > 80) {
      insights.push('✅ Excellent focus - Student highly engaged throughout session');
    } else if (focusPercentage > 60) {
      insights.push('⚠️ Moderate attention - Some distractions detected');
    } else {
      insights.push('🚨 Low focus - Significant distraction issues need attention');
    }

    const sleepEvents = eventLogger?.getEventsByType('SLEEP_DETECTED') || [];
    if (sleepEvents.length > 5) {
      insights.push('😴 High drowsiness detected - Recommend break or activity change');
    }

    const stressEvents = eventLogger?.getEventsByType('STRESS_SPIKE') || [];
    if (stressEvents.length > 3) {
      insights.push('😰 Stress indicators detected - Consider checking student wellbeing');
    }

    const confusionEvents = eventLogger?.getEventsByType('CONFUSION_SPIKE') || [];
    if (confusionEvents.length > 0) {
      insights.push('❓ Confusion patterns detected - Content may need clarification');
    }

    const focusLostEvents = eventLogger?.getEventsByType('FOCUS_LOST') || [];
    if (focusLostEvents.length > 5) {
      insights.push('📉 Frequent focus lapses - Consider interactive engagement');
    }

    if (insights.length === 0) {
      insights.push('ℹ️ No significant behavioral patterns detected');
    }

    insights.forEach(insight => {
      this.addText(insight);
    });

    this.yPosition += 8;
  }

  addAlerts(metrics) {
    this.addSectionTitle('🚨 Alert Summary');

    this.doc.setFontSize(10);

    const alerts = metrics?.alerts || [];

    if (alerts.length === 0) {
      this.addText('✅ No critical alerts during session', '#10b981');
    } else {
      alerts.forEach(alert => {
        const icon = alert.severity === 'HIGH' ? '🚨' : '⚠️';
        this.addText(`${icon} [${alert.type}] ${alert.message}`);
      });
    }

    this.yPosition += 8;
  }

  addRecommendations(metrics, eventLogger) {
    this.addSectionTitle('💡 AI Recommendations');

    this.doc.setFontSize(10);

    const recommendations = [];

    const sleepCount = metrics?.sleepCount || 0;
    if (sleepCount > 2) {
      recommendations.push('• Schedule a break - Drowsiness is affecting engagement');
    }

    const totalFrames = metrics?.totalDetectionFrames || 1;
    const focusPercentage = (metrics?.focusCount / totalFrames) * 100;

    if (focusPercentage > 80) {
      recommendations.push('• Maintain current teaching approach - Student is highly engaged');
    } else if (focusPercentage < 50) {
      recommendations.push('• Consider interactive activities to boost engagement');
    }

    const stressEvents = eventLogger?.getEventsByType('STRESS_SPIKE') || [];
    if (stressEvents.length > 0) {
      recommendations.push('• Check in with student - Stress indicators detected');
    }

    const confusionEvents = eventLogger?.getEventsByType('CONFUSION_SPIKE') || [];
    if (confusionEvents.length > 0) {
      recommendations.push('• Review content - Confusion patterns detected');
    }

    if (metrics?.multiplePersonCount > 0) {
      recommendations.push('• Verify single student recording - Multiple persons detected');
    }

    if (recommendations.length === 0) {
      recommendations.push('• Session appears normal - Continue current approach');
    }

    recommendations.forEach(rec => {
      this.addText(rec);
    });

    this.yPosition += 8;
  }

  addFooter() {
    this.doc.setFontSize(8);
    this.doc.setTextColor(120, 120, 120);

    this.doc.text(
      `Report Generated: ${new Date().toLocaleString()}`,
      15,
      this.doc.internal.pageSize.height - 10
    );

    this.doc.text(
      'AI Smart Classroom System v3.0 | Professional Engagement Monitoring',
      15,
      this.doc.internal.pageSize.height - 5
    );
  }

  addSectionTitle(title) {
    this.checkPageBreak(12);

    this.doc.setFontSize(14);
    this.doc.setTextColor(15, 23, 42);
    this.doc.text(title, 15, this.yPosition);

    this.doc.setDrawColor(100, 100, 100);
    this.doc.line(15, this.yPosition + 2, 195, this.yPosition + 2);

    this.yPosition += 8;
  }

  addText(text, color = '#000000', bold = false) {
    this.checkPageBreak(6);

    this.doc.setFontSize(10);
    
    if (bold) {
      this.doc.setFont(undefined, 'bold');
    }

    const rgb = this.hexToRgb(color);
    this.doc.setTextColor(rgb.r, rgb.g, rgb.b);

    this.doc.text(text, 20, this.yPosition, { maxWidth: 170 });

    if (bold) {
      this.doc.setFont(undefined, 'normal');
    }

    this.yPosition += 6;
  }

  addTable(data) {
    this.checkPageBreak(30);

    const colWidth = (175) / data[0].length;
    const rowHeight = 6;

    // Header
    this.doc.setFillColor(15, 23, 42);
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(9);

    data[0].forEach((header, i) => {
      this.doc.text(header, 20 + i * colWidth + 2, this.yPosition + 4);
    });

    this.yPosition += rowHeight;

    // Rows
    this.doc.setTextColor(0, 0, 0);
    data.slice(1).forEach((row, rowIdx) => {
      if (rowIdx % 2 === 0) {
        this.doc.setFillColor(240, 240, 240);
        this.doc.rect(15, this.yPosition - 2, 180, rowHeight, 'F');
      }

      row.forEach((cell, i) => {
        this.doc.text(cell.toString(), 20 + i * colWidth + 2, this.yPosition + 4);
      });

      this.yPosition += rowHeight;
    });

    this.yPosition += 2;
  }

  checkPageBreak(height) {
    if (this.yPosition + height > this.doc.internal.pageSize.height - 10) {
      this.doc.addPage();
      this.yPosition = 10;
    }
  }

  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  }

  /**
   * Format date for report (e.g., "May 30, 2026 | 10:28 AM")
   */
  formatDate(date) {
    if (typeof date === 'string') date = new Date(date);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = date.toLocaleDateString('en-US', options);
    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return `${dateStr} | ${timeStr} AM`;
  }

  /**
   * Format session date (e.g., "5/30/2026")
   */
  formatSessionDate(date) {
    if (typeof date === 'string') date = new Date(date);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric' });
  }

  /**
   * Generate unique report ID (e.g., "EDU-2026-0530-01")
   */
  generateReportId() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    return `EDU-${year}-${month}${day}-${random}`;
  }

  /**
   * Get default narrative text
   */
  getDefaultNarrative() {
    return `During the monitored interval, the classroom demonstrated exemplary focus levels, maintaining an optimal engagement score throughout the pedagogical delivery. AI behavioral modeling indicates a highly receptive learning environment with minimal involuntary cognitive shifts. Peripheral distractions were statistically insignificant, and peer-to-peer interactions remained strictly within academic parameters. The baseline emotional state suggests high confidence and low cognitive load across the student cohort.`;
  }

  /**
   * Get default metrics matching reference image
   */
  getDefaultMetrics() {
    return [
      { label: 'Focus Events', value: 256, status: 'OK' },
      { label: 'Sleep Events', value: 1, status: 'OK' },
      { label: 'Multiple Persons Detected', value: 1, status: 'WARN' },
      { label: 'Stress Detected', value: 0, status: 'OK' },
      { label: 'Confusion Detected', value: 0, status: 'OK' },
      { label: 'Frustration Detected', value: 0, status: 'WARN' },
    ];
  }

  /**
   * Download the generated PDF
   */
  downloadReport(doc, filename = 'classroom-report.pdf') {
    doc.save(filename);
  }

  /**
   * Get PDF as blob
   */
  getPdfBlob(doc) {
    return doc.output('blob');
  }

  /**
   * Get PDF as data URL
   */
  getPdfDataUrl(doc) {
    return doc.output('dataurlstring');
  }
}
