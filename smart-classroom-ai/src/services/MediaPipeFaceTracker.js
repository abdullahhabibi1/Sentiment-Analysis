import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import FaceTrackerWorkerClass from "./face-tracker-worker?worker";

const WASM_PATH = "./mediapipe/wasm";
const MODEL_PATH = "./mediapipe/face_landmarker.task";

/**
 * Runs MediaPipe FaceLandmarker on a dedicated Web Worker thread so WASM
 * inference never blocks the main thread's rAF / React renders.
 * Falls back to synchronous main-thread detection if the worker fails.
 *
 * detectForVideo(videoEl, timestamp, onResult) is async — onResult fires
 * with the faceLandmarks array when the frame is processed.
 */
export class MediaPipeFaceTracker {
  constructor() {
    this.worker = null;
    this.landmarker = null;   // only used in main-thread fallback
    this.ready = false;
    this.delegate = null;
    this._onResult = null;
    this._useWorker = false;
  }

  async initialize() {
    try {
      await this._initWorker();
      this._useWorker = true;
    } catch (err) {
      console.warn("[MediaPipeFaceTracker] Worker unavailable, falling back to main thread:", err.message);
      if (this.worker) { this.worker.terminate(); this.worker = null; }
      await this._initMainThread();
      this._useWorker = false;
    }
    return true;
  }

  _initWorker() {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Worker init timeout")), 30000);

      this.worker = new FaceTrackerWorkerClass();
      this.worker.onerror = (err) => { clearTimeout(timeout); reject(err); };
      this.worker.onmessage = (e) => {
        const { type } = e.data;
        if (type === "ready") {
          clearTimeout(timeout);
          this.ready = true;
          this.delegate = e.data.delegate + " (worker)";
          console.log(`[MediaPipeFaceTracker] Worker ready — delegate: ${this.delegate}`);
          resolve(true);
        } else if (type === "result") {
          if (this._onResult) this._onResult(e.data.faceLandmarks);
        } else if (type === "error") {
          clearTimeout(timeout);
          reject(new Error(e.data.message));
        }
      };

      // Absolute URLs so the worker can resolve them regardless of its own location
      const wasmPath = new URL("./mediapipe/wasm", window.location.href).href;
      const modelPath = new URL("./mediapipe/face_landmarker.task", window.location.href).href;
      this.worker.postMessage({ type: "init", wasmPath, modelPath });
    });
  }

  async _initMainThread() {
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    try {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: "GPU" },
        runningMode: "VIDEO", numFaces: 1,
        outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false,
      });
      this.delegate = "GPU (main thread)";
    } catch {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: "CPU" },
        runningMode: "VIDEO", numFaces: 1,
        outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false,
      });
      this.delegate = "CPU (main thread)";
    }
    this.ready = true;
    console.log(`[MediaPipeFaceTracker] Main-thread ready — delegate: ${this.delegate}`);
  }

  /**
   * Async detection — onResult(faceLandmarks[]) fires when the frame is done.
   * In worker mode: non-blocking (runs on the worker thread).
   * In fallback mode: synchronous, onResult fires before detectForVideo returns.
   */
  detectForVideo(videoEl, timestamp, onResult) {
    if (!this.ready) return;

    if (this._useWorker && this.worker) {
      this._onResult = onResult;
      createImageBitmap(videoEl)
        .then((bmp) => this.worker.postMessage({ type: "detect", imageBitmap: bmp, timestamp }, [bmp]))
        .catch(() => onResult([]));
    } else if (this.landmarker) {
      try {
        const result = this.landmarker.detectForVideo(videoEl, timestamp);
        onResult(result?.faceLandmarks || []);
      } catch {
        onResult([]);
      }
    }
  }

  close() {
    if (this.worker) { this.worker.terminate(); this.worker = null; }
    if (this.landmarker) { this.landmarker.close(); this.landmarker = null; }
    this.ready = false;
  }
}
