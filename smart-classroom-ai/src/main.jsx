console.log('[MAIN.JSX] Top-level script execution started - BEFORE imports');

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

console.log('[MAIN.JSX] Imports completed successfully');

// Set up global logging that doesn't depend on console override
window.appLogs = window.appLogs || [];
function logEvent(msg) {
  console.log(msg);
  window.appLogs.push({ time: Date.now(), msg });
  // Send via IPC too
  if (window.electronAPI?.getAppVersion) {
    window.dispatchEvent(new CustomEvent('app-log', { detail: msg }));
  }
}

logEvent('Main.jsx: Entry point loaded');

const rootElement = document.getElementById('root');
logEvent(`Main.jsx: Root element found: ${rootElement ? 'YES' : 'NO'}`);

if (!rootElement) {
  const err = 'Root element not found - cannot mount React app';
  logEvent(`ERROR: ${err}`);
  throw new Error(err);
}

logEvent('Main.jsx: Creating React root');

try {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
  logEvent('Main.jsx: React app mounted successfully');
} catch (error) {
  logEvent(`ERROR: Failed to mount React app: ${error.message}`);
  throw error;
}

console.log('✅ React app rendered');
