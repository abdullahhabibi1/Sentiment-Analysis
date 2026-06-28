/**
 * Report Generation Examples
 * Shows how to use ReportExporter to generate PDF reports
 */

import { ReportExporter, generateReport, generateSampleReport } from './ReportExporter.js';

/**
 * Example 1: Generate a report with sample data (matches reference image)
 */
export function example_generateSampleReport() {
  console.log('📄 Generating sample report...');
  const result = generateSampleReport();
  console.log('✅ Report generated:', result.filename);
}

/**
 * Example 2: Generate report with custom session data
 */
export function example_generateCustomReport() {
  const sessionData = {
    duration: '15m 30s',
    date: new Date(),
    engagementScore: 92.5,
    narrative: 'Custom narrative about your classroom session...',
  };

  const metrics = [
    { label: 'Focus Events', value: 245, status: 'OK' },
    { label: 'Sleep Events', value: 0, status: 'OK' },
    { label: 'Multiple Persons Detected', value: 2, status: 'WARN' },
    { label: 'Stress Detected', value: 1, status: 'WARN' },
    { label: 'Confusion Detected', value: 0, status: 'OK' },
    { label: 'Frustration Detected', value: 1, status: 'WARN' },
  ];

  const result = generateReport(sessionData, metrics, 'my-custom-report.pdf');
  console.log('✅ Custom report generated:', result.filename);
}

/**
 * Example 3: Generate as blob (for API upload)
 */
export async function example_generateAsBlob() {
  const sessionData = {
    duration: '12m 58s',
    date: new Date(),
    engagementScore: 100.0,
  };

  const metrics = [
    { label: 'Focus Events', value: 256, status: 'OK' },
    { label: 'Sleep Events', value: 1, status: 'OK' },
  ];

  const blob = ReportExporter.generateAsBlob(sessionData, metrics);
  console.log('📦 Generated blob:', blob);

  // Example: Upload to server
  // const formData = new FormData();
  // formData.append('report', blob, 'report.pdf');
  // await fetch('/api/upload-report', { method: 'POST', body: formData });
}

/**
 * Example 4: Generate as data URL (for preview in iframe)
 */
export function example_generateAsDataUrl() {
  const sessionData = { engagementScore: 95 };
  const metrics = [{ label: 'Focus Events', value: 250, status: 'OK' }];

  const dataUrl = ReportExporter.generateAsDataUrl(sessionData, metrics);
  console.log('🔗 Data URL generated:', dataUrl.substring(0, 100) + '...');

  // Example: Show in iframe
  // const iframe = document.createElement('iframe');
  // iframe.src = dataUrl;
  // document.body.appendChild(iframe);
}

/**
 * Example 5: Generate from event logger
 */
export function example_generateFromEventLogger(eventLogger) {
  const sessionInfo = {
    duration: '12m 58s',
    date: new Date(),
    engagementScore: 85.0,
  };

  const result = ReportExporter.createFromEventLogger(eventLogger, sessionInfo);
  console.log('✅ Report from event logger:', result.filename);
}

/**
 * Usage in React component:
 *
 * import { generateReport } from './ReportExporter.js';
 *
 * function ReportButton() {
 *   const handleGenerateReport = () => {
 *     const metrics = [
 *       { label: 'Focus Events', value: 256, status: 'OK' },
 *       { label: 'Sleep Events', value: 1, status: 'OK' },
 *     ];
 *
 *     generateReport({ engagementScore: 100 }, metrics);
 *   };
 *
 *   return <button onClick={handleGenerateReport}>Generate PDF Report</button>;
 * }
 */

/**
 * Run examples
 */
export function runAllExamples() {
  console.log('🚀 Running report generation examples...\n');

  example_generateSampleReport();
  example_generateCustomReport();
  example_generateAsBlob();
  example_generateAsDataUrl();

  console.log('\n✅ All examples completed!');
}

// Auto-run if imported directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllExamples();
}

export default { example_generateSampleReport, example_generateCustomReport };
