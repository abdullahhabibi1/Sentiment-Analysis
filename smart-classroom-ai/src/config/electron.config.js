/**
 * Electron Configuration
 * Performance optimizations and security settings
 */
/* eslint-disable no-undef */

export const ELECTRON_CONFIG = {
  // Window Configuration
  window: {
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    show: false,
  },

  // Development
  isDev: process.env.NODE_ENV === 'development',
  devServerUrl: 'http://localhost:5173',

  // Security
  security: {
    nodeIntegration: false,
    contextIsolation: true,
    enableRemoteModule: false,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
  },

  // Performance
  performance: {
    // Memory monitoring interval (ms)
    memoryCheckInterval: 10000,

    // Memory thresholds
    warningThreshold: 800, // MB
    criticalThreshold: 1200, // MB

    // Webcam resolution (optimized for performance)
    webcamWidth: 640,
    webcamHeight: 480,

    // Detection interval (ms)
    detectionInterval: 400,

    // Face detector configuration
    faceDetector: {
      model: 'TinyFaceDetector',
      inputSize: 416,
      scoreThreshold: 0.5,
    },

    // TensorFlow.js settings
    tensorflow: {
      backend: 'webgl',
      // Enable WebGL texture reshuffle to reduce memory
      enableOptimizations: true,
    },

    // Array size limits (prevent unbounded growth)
    emotionHistoryMax: 100,
    headPoseDataMax: 50,
    eyeGazeDataMax: 50,
    behaviorEventsMax: 500,
  },

  // Display
  display: {
    // Scale factor for high DPI displays
    deviceScaleFactor: 1,

    // Disable V8 code caching to reduce memory
    disableV8CodeCache: true,

    // GPU compositing settings
    disableGpuCompositing: false,
    enableUnsafeWebgpu: false,
  },

  // Paths
  paths: {
    models: '/models',
    icon: '/icon.png',
  },

  // App Information
  app: {
    name: 'Smart Classroom AI',
    version: '0.0.1',
    description: 'Real-time AI engagement and behavioral analysis',
    author: 'Smart Classroom Team',
  },

  // Feature Flags
  features: {
    enablePdfExport: true,
    enableIndexedDbStorage: true,
    enableMemoryMonitoring: true,
    enablePerformanceMonitoring: true,
  },

  // Logging
  logging: {
    enabled: true,
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'error',
  },
};

export default ELECTRON_CONFIG;
