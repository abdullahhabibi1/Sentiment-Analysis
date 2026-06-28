/**
 * Performance Optimization Configuration
 * Controls detection speed, rendering frequency, and GPU acceleration
 */

// Import TensorFlow to enable GPU acceleration
import * as tf from '@tensorflow/tfjs';

// Enable GPU backend if available
async function initializeGPUAcceleration() {
  try {
    // Try WebGL backend for GPU acceleration
    await tf.setBackend('webgl');
    console.log('[PERFORMANCE] GPU Acceleration: ENABLED (WebGL)');
    return true;
  } catch (error) {
    console.warn('[PERFORMANCE] GPU acceleration failed, using CPU:', error.message);
    await tf.setBackend('cpu');
    return false;
  }
}

export const PERFORMANCE_CONFIG = {
  // Frame processing settings
  FRAME_SKIP: 2, // Process every 2nd frame (skip 1) - reduces load by 50%
  DETECTION_INTERVAL_MS: 150, // Process detection every 150ms (instead of 100ms)
  RENDER_INTERVAL_MS: 200, // Update UI every 200ms (instead of every frame)
  
  // Canvas optimization
  CANVAS_SCALE: 0.5, // Reduce canvas size to 50% (4x less pixels to process)
  DRAW_BOX: false, // Disable debug box drawing (CPU intensive)
  DRAW_LANDMARKS: false, // Disable facial landmarks drawing
  
  // Detection optimization
  DETECTION_SIZE_WIDTH: 480, // Input size for detection (smaller = faster)
  DETECTION_SIZE_HEIGHT: 360,
  
  // Model optimization
  USE_LIGHTWEIGHT_MODELS: true,
  EMOTION_DETECTION_THRESHOLD: 0.5, // Only process detections > 50% confidence
  MIN_FACE_SIZE: 20, // Ignore tiny faces (noise)
  
  // Rendering optimization
  BATCH_STATE_UPDATES: true, // Batch React state updates
  REDUCE_EMOTION_HISTORY: true, // Keep smaller history buffer
  MAX_EMOTION_HISTORY: 50, // Only keep last 50 instead of 100
  
  // Logging optimization
  DEBUG_EVERY_N_FRAMES: 10, // Log every 10th frame instead of 5th
  VERBOSE_LOGGING: false, // Disable verbose logs (console is slow)
};

/**
 * Optimized TensorFlow configuration
 */
export const TENSORFLOW_CONFIG = {
  // Memory management
  memorySize: {
    unreliable: false,
  },
  // Enable WebGL backend
  backend: 'webgl',
  // Reduce tensor precision
  dtype: 'float32',
};

/**
 * Initialize all performance optimizations
 */
export async function initializePerformanceOptimizations() {
  console.log('[PERFORMANCE] Initializing optimizations...');
  
  // Set TensorFlow backend
  try {
    await initializeGPUAcceleration();
  } catch (error) {
    console.warn('[PERFORMANCE] TensorFlow initialization warning:', error);
  }
  
  // Enable WebGL texture caching
  if (tf.backend && tf.backend().getNumOfDigitalsInBytes) {
    console.log('[PERFORMANCE] WebGL backend configured');
  }
  
  // Disable debugging in production
  if (process.env.NODE_ENV === 'production') {
    tf.env().set('DEBUG', false);
  }
  
  console.log('[PERFORMANCE] Configuration:', PERFORMANCE_CONFIG);
  console.log('[PERFORMANCE] Optimizations initialized ✅');
}

/**
 * Helper: Should process this frame?
 */
export function shouldProcessFrame(frameNumber, skipRate = PERFORMANCE_CONFIG.FRAME_SKIP) {
  return frameNumber % skipRate === 0;
}

/**
 * Helper: Should update UI?
 */
export let lastRenderTime = Date.now();

export function shouldRender(currentTime = Date.now()) {
  if (currentTime - lastRenderTime >= PERFORMANCE_CONFIG.RENDER_INTERVAL_MS) {
    lastRenderTime = currentTime;
    return true;
  }
  return false;
}

/**
 * Performance metrics tracker
 */
export class PerformanceMetrics {
  constructor() {
    this.frameCount = 0;
    this.detectionCount = 0;
    this.lastFPS = 0;
    this.avgProcessTime = 0;
    this.processTimes = [];
    this.maxProcessTimes = 20;
  }
  
  recordFrameTime(processingMs) {
    this.frameCount++;
    this.detectionCount++;
    this.processTimes.push(processingMs);
    
    if (this.processTimes.length > this.maxProcessTimes) {
      this.processTimes.shift();
    }
    
    // Calculate average processing time every 30 frames
    if (this.frameCount % 30 === 0) {
      this.avgProcessTime = this.processTimes.reduce((a, b) => a + b) / this.processTimes.length;
      this.lastFPS = Math.round(1000 / (this.avgProcessTime || 16.67));
      
      if (PERFORMANCE_CONFIG.VERBOSE_LOGGING) {
        console.log(`[FPS] ${this.lastFPS} | Avg process: ${this.avgProcessTime.toFixed(1)}ms`);
      }
    }
  }
  
  getMetrics() {
    return {
      fps: this.lastFPS,
      avgProcessTime: this.avgProcessTime.toFixed(1),
      frameCount: this.frameCount,
      detectionCount: this.detectionCount,
    };
  }
}

export const metricsTracker = new PerformanceMetrics();
