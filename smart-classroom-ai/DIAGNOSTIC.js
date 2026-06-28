/**
 * Diagnostic Test Script for App Loading
 * Paste this in Electron DevTools Console
 */

async function runDiagnostics() {
  console.log('🔍 Running App Diagnostics...\n');
  
  const results = {
    app: 'Unknown',
    issues: [],
    warnings: [],
    info: [],
  };

  // Check 1: React Root
  const root = document.getElementById('root');
  if (root) {
    console.log('✅ React root element found');
    results.info.push('Root element: OK');
    
    if (root.children.length === 0) {
      console.warn('⚠️  Root element is empty - App did not render!');
      results.issues.push('React app did not render to #root');
    } else {
      console.log('✅ React App rendered:', root.innerHTML.substring(0, 100) + '...');
      results.info.push('App rendered: YES');
    }
  } else {
    console.error('❌ React root element NOT found!');
    results.issues.push('No #root element');
  }

  // Check 2: CSS Loaded
  const stylesheets = document.styleSheets;
  let cssFound = false;
  for (let i = 0; i < stylesheets.length; i++) {
    try {
      if (stylesheets[i].href && stylesheets[i].href.includes('index')) {
        cssFound = true;
        console.log('✅ Tailwind CSS loaded:', stylesheets[i].href);
        results.info.push('CSS: Loaded');
        break;
      }
    } catch (e) {
      // Cross-origin or same-origin issues
    }
  }
  if (!cssFound) {
    console.warn('⚠️  CSS stylesheet not found');
    results.warnings.push('CSS may not have loaded');
  }

  // Check 3: face-api.js
  if (window.faceapi) {
    console.log('✅ face-api.js loaded');
    results.info.push('face-api.js: Loaded');
  } else {
    console.error('❌ face-api.js NOT loaded');
    results.issues.push('face-api.js missing');
  }

  // Check 4: React
  if (window.React) {
    console.log('✅ React loaded');
    results.info.push('React: Loaded');
  } else {
    console.warn('⚠️  React not in window (might be bundled)');
    results.warnings.push('React not in window.React');
  }

  // Check 5: electronAPI
  if (window.electronAPI) {
    console.log('✅ Electron API available');
    results.info.push('Electron API: Available');
  } else {
    console.warn('⚠️  Electron API not available (running in web mode?)');
    results.warnings.push('Electron API unavailable');
  }

  // Check 6: Console Errors
  console.log('\n📋 Recent Console Messages:');
  
  // Check for specific error patterns
  const bodyText = document.body.innerText || '';
  if (bodyText.includes('Error') || bodyText.includes('error')) {
    console.warn('⚠️  Error text found in page');
    results.warnings.push('Error messages on page');
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 DIAGNOSTIC SUMMARY');
  console.log('='.repeat(50));
  
  if (results.issues.length === 0) {
    console.log('✅ No critical issues found!');
  } else {
    console.error('❌ ISSUES:');
    results.issues.forEach(issue => console.error('  - ' + issue));
  }

  if (results.warnings.length > 0) {
    console.warn('⚠️  WARNINGS:');
    results.warnings.forEach(warning => console.warn('  - ' + warning));
  }

  console.log('\n✅ INFO:');
  results.info.forEach(info => console.log('  - ' + info));

  console.log('\n' + '='.repeat(50));
  console.log('🔧 NEXT STEPS:');
  console.log('  1. If CSS not loaded → Check vite build output');
  console.log('  2. If root empty → Check App.jsx for errors');
  console.log('  3. If face-api missing → Check imports in App.jsx');
  console.log('  4. Run: testIntegration() to test IPC');
  console.log('='.repeat(50) + '\n');

  return results;
}

// Auto-run
console.log('🏥 App Diagnostics Ready!');
console.log('Run: runDiagnostics() to start\n');
window.runDiagnostics = runDiagnostics;
