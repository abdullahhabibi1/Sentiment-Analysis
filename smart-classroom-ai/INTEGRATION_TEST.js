/**
 * Integration Test - Backend & Frontend Connection
 * This file tests all Electron IPC communication channels
 * Run this in the browser console (DevTools)
 */

async function testElectronIntegration() {
  console.log('🚀 Starting Integration Tests...\n');

  const results = {
    passed: [],
    failed: [],
  };

  // Test 1: Check if electronAPI is available
  try {
    if (window.electronAPI) {
      console.log('✅ Test 1: electronAPI is available');
      results.passed.push('electronAPI availability');
    } else {
      throw new Error('electronAPI not found');
    }
  } catch (error) {
    console.error('❌ Test 1 Failed:', error.message);
    results.failed.push('electronAPI availability: ' + error.message);
  }

  // Test 2: Get App Version
  try {
    const version = await window.electronAPI.getAppVersion();
    console.log('✅ Test 2: App Version Retrieved:', version);
    results.passed.push('getAppVersion: ' + version);
  } catch (error) {
    console.error('❌ Test 2 Failed:', error.message);
    results.failed.push('getAppVersion: ' + error.message);
  }

  // Test 3: Get System Info
  try {
    const sysInfo = await window.electronAPI.getSystemInfo();
    console.log('✅ Test 3: System Info Retrieved:', sysInfo);
    results.passed.push('getSystemInfo');
  } catch (error) {
    console.error('❌ Test 3 Failed:', error.message);
    results.failed.push('getSystemInfo: ' + error.message);
  }

  // Test 4: Get Memory Usage
  try {
    const memUsage = await window.electronAPI.getMemoryUsage();
    console.log('✅ Test 4: Memory Usage Retrieved:', memUsage);
    results.passed.push('getMemoryUsage');
  } catch (error) {
    console.error('❌ Test 4 Failed:', error.message);
    results.failed.push('getMemoryUsage: ' + error.message);
  }

  // Test 5: Get App Path
  try {
    const appPath = await window.electronAPI.getAppPath();
    console.log('✅ Test 5: App Path Retrieved:', appPath);
    results.passed.push('getAppPath');
  } catch (error) {
    console.error('❌ Test 5 Failed:', error.message);
    results.failed.push('getAppPath: ' + error.message);
  }

  // Test 6: Create Session Directory
  try {
    const sessionResult = await window.electronAPI.createSessionDir('test-session-' + Date.now());
    console.log('✅ Test 6: Session Directory Created:', sessionResult);
    results.passed.push('createSessionDir');
  } catch (error) {
    console.error('❌ Test 6 Failed:', error.message);
    results.failed.push('createSessionDir: ' + error.message);
  }

  // Test 7: Save JSON Test
  try {
    const testData = { test: 'data', timestamp: Date.now() };
    const jsonResult = await window.electronAPI.saveJson(testData, 'test-integration-' + Date.now());
    console.log('✅ Test 7: JSON Saved:', jsonResult);
    results.passed.push('saveJson');
  } catch (error) {
    console.error('❌ Test 7 Failed:', error.message);
    results.failed.push('saveJson: ' + error.message);
  }

  // Test 8: Save CSV Test
  try {
    const csvContent = 'name,value\ntest,123\n';
    const csvResult = await window.electronAPI.saveCsv(csvContent, 'test-integration-' + Date.now());
    console.log('✅ Test 8: CSV Saved:', csvResult);
    results.passed.push('saveCsv');
  } catch (error) {
    console.error('❌ Test 8 Failed:', error.message);
    results.failed.push('saveCsv: ' + error.message);
  }

  // Summary
  console.log('\n📊 Integration Test Summary:');
  console.log('───────────────────────────');
  console.log(`✅ Passed: ${results.passed.length}`);
  console.log(`❌ Failed: ${results.failed.length}`);
  console.log(`Total: ${results.passed.length + results.failed.length}\n`);

  if (results.failed.length > 0) {
    console.log('Failed Tests:');
    results.failed.forEach(f => console.log('  - ' + f));
  }

  console.log('\n✨ Integration test complete!');
  return results;
}

// Export for console usage
window.testIntegration = testElectronIntegration;

// Auto-run tests on page load
console.log('📝 Integration test function loaded.');
console.log('Run: testIntegration() to start tests');
