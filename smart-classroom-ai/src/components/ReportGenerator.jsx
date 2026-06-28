/**
 * ReportGenerator Component
 * Provides UI to generate and download classroom reports
 */

import React, { useState } from 'react';
import { ReportExporter } from '../services/ReportExporter.js';

export function ReportGeneratorComponent() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);

  const handleGenerateSampleReport = async () => {
    setIsGenerating(true);
    try {
      const result = ReportExporter.generateSampleReport();
      setReportGenerated(true);
      setTimeout(() => setReportGenerated(false), 3000);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Report Generator</h2>
          <p className="text-gray-600 mt-2">Generate PDF reports with monitoring metrics and engagement analysis</p>
        </div>
        <div className="text-5xl">📄</div>
      </div>

      {/* Sample Report Button */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-3">Quick Actions</h3>
        <button
          onClick={handleGenerateSampleReport}
          disabled={isGenerating}
          className={`px-6 py-3 rounded-lg font-semibold transition ${
            isGenerating
              ? 'bg-gray-400 cursor-not-allowed text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isGenerating ? '⏳ Generating...' : '📥 Generate Sample Report'}
        </button>

        {reportGenerated && (
          <div className="mt-3 p-3 bg-green-100 border-l-4 border-green-600 rounded">
            <p className="text-green-800">✅ Report generated successfully!</p>
          </div>
        )}
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-600">
          <h4 className="font-semibold text-blue-900 mb-2">📊 Professional Format</h4>
          <p className="text-sm text-blue-700">Reports match the reference design with all metrics and analytics</p>
        </div>

        <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-600">
          <h4 className="font-semibold text-green-900 mb-2">📈 Complete Metrics</h4>
          <p className="text-sm text-green-700">Includes engagement scores, focus events, stress, and confusion detection</p>
        </div>

        <div className="p-4 bg-orange-50 rounded-lg border-l-4 border-orange-600">
          <h4 className="font-semibold text-orange-900 mb-2">⬇️ Easy Download</h4>
          <p className="text-sm text-orange-700">One-click PDF download with automatic filename based on date</p>
        </div>
      </div>

      {/* Integration Guide */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Integration Guide</h3>
        <pre className="bg-gray-800 text-gray-100 p-4 rounded text-sm overflow-x-auto">
{`// 1. Basic usage
import { generateReport } from '../services/ReportExporter.js';

const sessionData = {
  duration: '12m 58s',
  date: new Date('2026-05-30'),
  engagementScore: 100.0,
};

const metrics = [
  { label: 'Focus Events', value: 256, status: 'OK' },
  { label: 'Sleep Events', value: 1, status: 'OK' },
];

// Generate and download
generateReport(sessionData, metrics, 'report.pdf');

// 2. With event logger
import { ReportExporter } from '../services/ReportExporter.js';

const result = ReportExporter.createFromEventLogger(
  eventLogger,
  sessionInfo
);`}
        </pre>
      </div>
    </div>
  );
}

/**
 * Simple button component for reports
 */
export function GenerateReportButton({ sessionData = {}, metrics = [], filename = null }) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      ReportExporter.generateAndDownload(sessionData, metrics, filename);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`px-4 py-2 rounded font-semibold transition ${
        loading
          ? 'bg-gray-400 cursor-not-allowed'
          : 'bg-blue-600 hover:bg-blue-700 text-white'
      }`}
    >
      {loading ? '⏳ Generating...' : '📥 Download Report'}
    </button>
  );
}

/**
 * Report preview component
 */
export function ReportPreviewComponent({ sessionData = {}, metrics = [] }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePreview = async () => {
    setLoading(true);
    try {
      const dataUrl = ReportExporter.generateAsDataUrl(sessionData, metrics);
      setPreviewUrl(dataUrl);
    } catch (error) {
      console.error('Error generating preview:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        onClick={handlePreview}
        disabled={loading}
        className={`px-4 py-2 rounded font-semibold transition ${
          loading
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {loading ? '⏳ Loading...' : '👁️ Preview Report'}
      </button>

      {previewUrl && (
        <div className="border rounded-lg overflow-hidden">
          <iframe
            src={previewUrl}
            className="w-full h-96 rounded"
            title="Report Preview"
          />
        </div>
      )}
    </div>
  );
}

export default ReportGeneratorComponent;
