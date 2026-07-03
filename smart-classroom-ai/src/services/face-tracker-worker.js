import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let landmarker = null;
let ready = false;

async function initialize({ wasmPath, modelPath }) {
  try {
    const vision = await FilesetResolver.forVisionTasks(wasmPath);
    let delegate = "GPU";
    try {
      landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
    } catch {
      delegate = "CPU";
      landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate: "CPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
    }
    ready = true;
    self.postMessage({ type: "ready", delegate });
  } catch (err) {
    self.postMessage({ type: "error", message: err.message });
  }
}

self.onmessage = (e) => {
  const { type } = e.data;

  if (type === "init") {
    initialize(e.data);
    return;
  }

  if (type === "detect" && ready && landmarker) {
    const { imageBitmap, timestamp } = e.data;
    try {
      const result = landmarker.detectForVideo(imageBitmap, timestamp);
      imageBitmap.close();
      self.postMessage({ type: "result", faceLandmarks: result?.faceLandmarks || [] });
    } catch {
      try { imageBitmap.close(); } catch {}
      self.postMessage({ type: "result", faceLandmarks: [] });
    }
  }
};
