import { useEffect, useRef, useState, useCallback } from "react";
import * as faceapi from "face-api.js";
import * as tf from "@tensorflow/tfjs";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import { TrendingUp, Brain } from "lucide-react";

import {
  DetectionService,
  DatabaseService,
  ReportGenerator,
  EyeTrackingService,
  HeadPoseService,
  BehaviorEventLogger,
} from "./services.js";

import { AIEngine } from "./services/AIEngine.js";
import { useElectron } from "./hooks/useElectron.js";
import { useFilePersistence } from "./hooks/useFilePersistence.js";
import { EmotionDisplay } from "./components/EmotionDisplay.jsx";

function App() {

  const videoRef = useRef();
  const canvasRef = useRef();

  // ELECTRON - Always call hooks at top level
  let electron = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    electron = useElectron();
  } catch (e) {
    console.warn('Electron hook error:', e);
  }

  // FILE PERSISTENCE (Real-time saving to disk) - Always call hooks at top level
  let persistence = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    persistence = useFilePersistence();
  } catch (e) {
    console.warn('FilePersistence hook error:', e);
  }

  // SERVICES
  const detectionServiceRef = useRef(null);
  const dbServiceRef = useRef(null);
  const reportGeneratorRef = useRef(null);
  const aiEngineRef = useRef(null);
  const eyeTrackingRef = useRef(null);
  const headPoseRef = useRef(null);
  const behaviorEventLoggerRef = useRef(null);

  // NEW REFS
  const animationFrameRef = useRef(null);

  const modelsLoadedRef = useRef(false);

  const smoothedExpressionRef = useRef({
    angry: 0,
    sad: 0,
    fearful: 0,
    surprised: 0,
    happy: 0,
    neutral: 0,
  });

  // CAMERA
  const [cameraOn, setCameraOn] = useState(false);
  const [streamData, setStreamData] = useState(null);

  // STATUS
  const [attentionStatus, setAttentionStatus] =
    useState("Focused");

  const [personStatus, setPersonStatus] =
    useState("Single Person");

  // METRICS
  const [focusCount, setFocusCount] =
    useState(0);

  const [sleepCount, setSleepCount] =
    useState(0);

  const [multiplePersonCount,
    setMultiplePersonCount] =
    useState(0);

  const [engagementScore,
    setEngagementScore] =
    useState(80);

  const [elapsedTime,
    setElapsedTime] =
    useState(0);

  // ADVANCED
  const [stressCount,
    setStressCount] =
    useState(0);

  const [confusionCount,
    setConfusionCount] =
    useState(0);

  const [behaviorAlerts,
    setBehaviorAlerts] =
    useState([]);

  const [aiInsights,
    setAiInsights] =
    useState([]);

  const [emotionHistory,
    setEmotionHistory] =
    useState([]);

  // EMOTION STATE - For real-time display
  const [emotions, setEmotions] = useState({
    angry: 0,
    sad: 0,
    fearful: 0,
    surprised: 0,
    happy: 0,
    neutral: 0,
  });

  // MODELS LOADING STATE
  const [modelsLoaded, setModelsLoaded] = useState(false);

  // STRESS LEVEL STATE
  const [stressLevel, setStressLevel] = useState({ level: 'low', score: 0, indicators: null });

  // VOICE FUSION STATE
  const [voiceFusionResult, setVoiceFusionResult] = useState(null);
  const [isFusionLoading, setIsFusionLoading] = useState(false);
  const [fusionError, setFusionError] = useState(null);

  const analyzeVoiceAndFace = async () => {
    console.log("👉 [analyzeVoiceAndFace] Clicked!");
    setIsFusionLoading(true);
    setFusionError(null);
    try {
      const payload = {
        face_expressions: {
          neutral: smoothedExpressionRef.current.neutral || 0,
          happy: smoothedExpressionRef.current.happy || 0,
          sad: smoothedExpressionRef.current.sad || 0,
          angry: smoothedExpressionRef.current.angry || 0,
          fearful: smoothedExpressionRef.current.fearful || 0,
          surprised: smoothedExpressionRef.current.surprised || 0,
          disgusted: 0,
        },
      };
      console.log("👉 [analyzeVoiceAndFace] Sending face expressions payload:", JSON.stringify(payload));
      
      const response = await fetch("http://127.0.0.1:5000/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      
      console.log("👉 [analyzeVoiceAndFace] Fetch response received. Status:", response.status);
      
      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("👉 [analyzeVoiceAndFace] Data parsed:", JSON.stringify(data));
      
      if (data.error) {
        throw new Error(data.error);
      }
      setVoiceFusionResult(data);
    } catch (err) {
      console.error("❌ [analyzeVoiceAndFace] Error:", err);
      setFusionError(err.message || "Failed to connect to fusion server");
    } finally {
      setIsFusionLoading(false);
      console.log("👉 [analyzeVoiceAndFace] Finished execution.");
    }
  };

  // OTHER REFS
  const timeIntervalRef = useRef(null);
  const voiceIntervalRef = useRef(null); // auto voice+face analysis timer

  const cameraActiveRef =
    useRef(false);

  const frameCounterRef =
    useRef(0);

  const persistedAlertKeysRef =
    useRef(new Set());

  // Functions with useCallback (defined before useEffect)
  const loadHistoricalAnalytics = useCallback(async () => {

    try {

      if (!dbServiceRef.current)
        return;

      // Historical analytics loaded
      // Available for future use via dbServiceRef.current

    } catch (error) {

      console.error(error);

    }

  }, []);

  const initializeDatabase = useCallback(async () => {

    try {

      if (dbServiceRef.current) {

        await dbServiceRef.current.init();

        await loadHistoricalAnalytics();

      }

    } catch (error) {

      console.error(error);

    }

  }, [loadHistoricalAnalytics]);

  useEffect(() => {
    console.log('INITIALIZING APP - useEffect starting');

    const loadModels = async () => {
      console.log('loadModels() called');
      
      let MODEL_URL = "./models";
      console.log('MODEL_URL set to:', MODEL_URL);
      
      const maxRetries = 3;
      let retryCount = 0;

      const attemptLoad = async () => {
        try {
          console.log(`Loading tiny face detector (attempt ${retryCount + 1})`);
          await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
          console.log('tinyFaceDetector loaded');
          
          console.log('Loading face landmarks');
          await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
          console.log('faceLandmark68Net loaded');
          
          console.log('Loading face expressions');
          await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
          console.log('faceExpressionNet LOADED - ALL MODELS READY');
          
          modelsLoadedRef.current = true;
          setModelsLoaded(true);
          return true;
        } catch (error) {
          retryCount++;
          console.error(`Load failed (${retryCount}/${maxRetries}):`, error.message);
          
          if (retryCount < maxRetries) {
            console.log('Retrying...');
            await new Promise(resolve => setTimeout(resolve, 500));
            return attemptLoad();
          }
          
          console.error('ALL RETRIES FAILED');
          modelsLoadedRef.current = false;
          setModelsLoaded(false);
          return false;
        }
      };

      return attemptLoad();
    };

    detectionServiceRef.current =
      new DetectionService();

    dbServiceRef.current =
      new DatabaseService();

    reportGeneratorRef.current =
      new ReportGenerator();

    aiEngineRef.current =
      new AIEngine();

    eyeTrackingRef.current =
      new EyeTrackingService();

    headPoseRef.current =
      new HeadPoseService();

    behaviorEventLoggerRef.current =
      new BehaviorEventLogger();

    aiEngineRef.current.initialize();

    loadModels();
    initializeDatabase();

  }, [initializeDatabase]);

  // PERIODIC EVENT SAVING (Database + File Persistence)
  useEffect(() => {
    if (!cameraActiveRef.current) return;

    const saveEventsInterval = setInterval(async () => {
      if (behaviorEventLoggerRef.current && dbServiceRef.current) {
        const buffer = behaviorEventLoggerRef.current.flushBuffer();
        if (buffer && buffer.length > 0) {
          try {
            // Save to IndexedDB
            await dbServiceRef.current.saveBehaviorEvents(buffer);
            
            // Save to local files (real-time persistence)
            if (persistence && persistence.isInitialized) {
              await persistence.saveBehaviorEvents(buffer);
            }
          } catch (error) {
            console.error('Error saving behavior events:', error);
          }
        }
      }
    }, 10000); // Save every 10 seconds

    return () => clearInterval(saveEventsInterval);
  }, [persistence]);

  // MEMORY OPTIMIZATION & CLEANUP
  useEffect(() => {
    if (!cameraActiveRef.current) return;

    const memoryCleanupInterval = setInterval(() => {
      // Trim large arrays to prevent memory leaks
      setEmotionHistory(prev => {
        if (prev.length > 100) {
          return prev.slice(-100);
        }
        return prev;
      });
    }, 5000); // Cleanup every 5 seconds

    return () => clearInterval(memoryCleanupInterval);
  }, []);

  // START CAMERA
  const startCamera = async () => {

    try {

      // Wait for models to load
      if (!modelsLoadedRef.current) {
        console.warn('⏳ Waiting for models to load...');
        let waitCount = 0;
        while (!modelsLoadedRef.current && waitCount < 30) {
          await new Promise(resolve => setTimeout(resolve, 100));
          waitCount++;
        }
        if (!modelsLoadedRef.current) {
          alert('Models failed to load. Please refresh and try again.');
          return;
        }
        console.log('✅ Models loaded, starting camera...');
      }

      detectionServiceRef.current =
        new DetectionService();

      eyeTrackingRef.current =
        new EyeTrackingService();

      headPoseRef.current =
        new HeadPoseService();

      behaviorEventLoggerRef.current =
        new BehaviorEventLogger();

      cameraActiveRef.current =
        true;

      frameCounterRef.current = 0;

      persistedAlertKeysRef.current =
        new Set();

      setElapsedTime(0);

      setFocusCount(0);

      setSleepCount(0);

      setStressCount(0);

      setConfusionCount(0);

      setMultiplePersonCount(0);

      setEmotionHistory([]);

      setBehaviorAlerts([]);

      setEmotions({
        angry: 0,
        sad: 0,
        fearful: 0,
        surprised: 0,
        happy: 0,
        neutral: 0,
      });

      const stream =
        await navigator
          .mediaDevices
          .getUserMedia({
            video: {
              width:  { ideal: 1280, min: 640 },
              height: { ideal: 720,  min: 480 },
              facingMode: "user",
              frameRate: { ideal: 30 },
              // Enhance image quality where browser supports it
              advanced: [{
                sharpness: 100,
                brightness: 128,
                contrast: 128,
                saturation: 128,
              }],
            },
            audio: false,
          });

      videoRef.current.srcObject =
        stream;

      setStreamData(stream);

      setCameraOn(true);

      timeIntervalRef.current =
        setInterval(() => {

          setElapsedTime(
            prev => prev + 1
          );

        }, 1000);

      detectFaces();

      // Auto voice+face analysis every 15 seconds during monitoring
      // Flask server records mic audio on its side when called
      voiceIntervalRef.current = setInterval(async () => {
        if (!cameraActiveRef.current) return;
        try {
          const payload = {
            face_expressions: {
              neutral:   smoothedExpressionRef.current.neutral   || 0,
              happy:     smoothedExpressionRef.current.happy     || 0,
              sad:       smoothedExpressionRef.current.sad       || 0,
              angry:     smoothedExpressionRef.current.angry     || 0,
              fearful:   smoothedExpressionRef.current.fearful   || 0,
              surprised: smoothedExpressionRef.current.surprised || 0,
              disgusted: 0,
            },
          };
          const response = await fetch('http://127.0.0.1:5000/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (response.ok) {
            const data = await response.json();
            if (!data.error) setVoiceFusionResult(data);
          }
        } catch (_) {
          // Silent — server may not be ready yet
        }
      }, 15000); // every 15 seconds

    } catch (error) {

      console.error(error);

      alert(
        "Camera access denied"
      );

    }

  };

  // STOP CAMERA
  const stopCamera = async () => {

    cameraActiveRef.current =
      false;

    cancelAnimationFrame(
      animationFrameRef.current
    );

    if (streamData) {

      streamData
        .getTracks()
        .forEach(track => {

          track.stop();

        });

      videoRef.current.srcObject =
        null;

      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current);
      }

      // Stop auto voice analysis
      if (voiceIntervalRef.current) {
        clearInterval(voiceIntervalRef.current);
        voiceIntervalRef.current = null;
      }

      // SAVE FINAL EVENTS
      if (behaviorEventLoggerRef.current && dbServiceRef.current) {
        try {
          const buffer = behaviorEventLoggerRef.current.flushBuffer();
          if (buffer && buffer.length > 0) {
            await dbServiceRef.current.saveBehaviorEvents(buffer);
            
            // Also save to files
            if (persistence && persistence.isInitialized) {
              await persistence.saveBehaviorEvents(buffer);
            }
          }
          const sessionSummary = behaviorEventLoggerRef.current.endSession();
          await dbServiceRef.current.saveSession({
            sessionId: behaviorEventLoggerRef.current.sessionId,
            summary: sessionSummary,
            engagementScore: engagementScore,
            focusCount,
            sleepCount,
            stressCount,
            confusionCount,
            multiplePersonCount,
          });

          // Export final session to files
          if (persistence && persistence.isInitialized) {
            const finalSessionData = {
              duration: elapsedTime,
              engagementScore,
              focusCount,
              sleepCount,
              stressCount,
              confusionCount,
              multiplePersonCount,
              emotionHistory,
              alerts: behaviorAlerts,
              summary: sessionSummary,
            };
            await persistence.exportFinal(finalSessionData);
          }
        } catch (error) {
          console.error('Error saving final events:', error);
        }
      }

      setCameraOn(false);

      generateInsights();

      await generatePDFReport();

      await loadHistoricalAnalytics();

    }

  };

  // DETECT FACES
  const detectFaces = useCallback(() => {

    let lastDetectionTime = Date.now();
    const detectionInterval = 300; // 300ms interval for real-time responsiveness
    let lastCanvasWidth = 0;
    let lastCanvasHeight = 0;

    const detect = async () => {

      if (
        !videoRef.current ||
        !cameraActiveRef.current
      ) {
        return;
      }

      const now = Date.now();
      const timeSinceLastDetection = now - lastDetectionTime;

      if (timeSinceLastDetection < detectionInterval) {
        animationFrameRef.current = requestAnimationFrame(detect);
        return;
      }

      lastDetectionTime = now;
      frameCounterRef.current++;

      const detections =
        await faceapi
          .detectAllFaces(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions({
              inputSize: 224,   // reduced from 416 — much faster on CPU
              scoreThreshold: 0.5,
            })
          )
          .withFaceLandmarks()
          .withFaceExpressions();

      const canvas = canvasRef.current;
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;

      // Only resize canvas when dimensions actually change (avoid GPU stall every frame)
      if (vw !== lastCanvasWidth || vh !== lastCanvasHeight) {
        canvas.width = vw;
        canvas.height = vh;
        lastCanvasWidth = vw;
        lastCanvasHeight = vh;
        faceapi.matchDimensions(canvas, { width: vw, height: vh });
      }

      const displaySize = { width: vw, height: vh };
      const resizedDetections = faceapi.resizeResults(detections, displaySize);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // High-quality rendering for HD canvas
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.clearRect(0, 0, canvas.width, canvas.height);


      // Draw bounding box + landmarks only (skip drawFaceExpressions — it is very slow)
      if (resizedDetections.length > 0) {
        try {
          faceapi.draw.drawDetections(canvas, resizedDetections);
          faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
        } catch (error) {
          // swallow canvas errors silently
        }
      }

      // MULTIPLE PERSONS
      if (detections.length > 1) {

        setPersonStatus(
          `${detections.length} Persons`
        );

        setMultiplePersonCount(
          prev => prev + 1
        );

        behaviorEventLoggerRef.current?.logMultiplePersons(
          detections.length,
          0.95
        );

      }

      // SINGLE PERSON
      else if (
        detections.length === 1
      ) {

        setPersonStatus(
          "Single Person"
        );

        const detection =
          detections[0];

        const landmarks =
          detection.landmarks;

        const expressions =
          detection.expressions;

        // SAFETY CHECK - Ensure expressions exist
        if (!expressions) {
          console.warn('⚠️ No expressions detected for face');
          animationFrameRef.current =
            requestAnimationFrame(
              detect
            );
          return;
        }

        // SMOOTHING
        const smooth =
          smoothedExpressionRef.current;

        smooth.angry =
          smooth.angry * 0.8 +
          expressions.angry * 0.2;

        smooth.sad =
          smooth.sad * 0.8 +
          expressions.sad * 0.2;

        smooth.fearful =
          smooth.fearful * 0.8 +
          expressions.fearful * 0.2;

        smooth.surprised =
          smooth.surprised * 0.8 +
          expressions.surprised * 0.2;

        smooth.happy =
          smooth.happy * 0.8 +
          expressions.happy * 0.2;

        smooth.neutral =
          smooth.neutral * 0.8 +
          expressions.neutral * 0.2;

        // UPDATE EMOTION STATE FOR REAL-TIME DISPLAY
        setEmotions({
          angry: smooth.angry,
          sad: smooth.sad,
          fearful: smooth.fearful,
          surprised: smooth.surprised,
          happy: smooth.happy,
          neutral: smooth.neutral,
        });

        // HEAD POSE - Advanced Estimation with Smoothing
        const headPoseData =
          headPoseRef.current
            .processFrame(landmarks);

        // GAZE & EYE TRACKING
        const gazeTracking =
          detectionServiceRef.current
            .trackEyeGaze(

              landmarks,

              displaySize.width,

              displaySize.height
            );

        const eyeData =
          eyeTrackingRef.current
            .processFrame(

              landmarks,

              gazeTracking,

              headPoseData
            );

        const { ear, focusAnalysis } =
          eyeData;

        // DROWSINESS - Advanced
        if (ear.smoothedEAR < 0.12) {

          setSleepCount(
            prev => prev + 1
          );

          behaviorEventLoggerRef.current?.logSleepDetected(
            Math.round((1 - ear.smoothedEAR) * 100),
            ear,
            0.9
          );

        }

        // ATTENTION & FOCUS
        if (
          gazeTracking.onScreen
        ) {

          setAttentionStatus(
            focusAnalysis.state === "focused" ? "Focused" : "Distracted"
          );

          setFocusCount(
            prev => prev + 1
          );

        }

        else {

          setAttentionStatus(
            "Away From Screen"
          );

        }

        // STRESS — compute stressLevel object and update state
        const stressScore = Math.round(Math.max(smooth.angry, smooth.fearful) * 100);
        const stressLevelVal = stressScore > 50 ? 'high' : stressScore > 25 ? 'medium' : 'low';

        if (
          smooth.angry > 0.5 ||
          smooth.fearful > 0.5
        ) {

          setStressCount(
            prev => prev + 1
          );

          behaviorEventLoggerRef.current?.logStressSpike(
            stressScore,
            smooth,
            0.85
          );

        }

        // Update stressLevel display
        setStressLevel({
          level: stressLevelVal,
          score: stressScore,
          indicators: {
            emotion: stressLevelVal === 'low' ? 'Calm' : stressLevelVal === 'medium' ? 'Tense' : 'Stressed',
            blinkRate: Math.round(ear.smoothedEAR * 20),
            gazeAway: gazeTracking.onScreen ? 0 : 100,
            headMovement: headPoseData?.direction || 'Center',
            focus: focusAnalysis?.confidence ? focusAnalysis.confidence * 100 : 70,
          },
        });

        // CONFUSION - Enhanced with Head Pose
        const confusionScore =
          aiEngineRef.current
            .calculateConfusionWithHeadPose(
              headPoseData,
              smooth,
              eyeData
            );

        if (confusionScore > 50) {

          setConfusionCount(
            prev => prev + 1
          );

          behaviorEventLoggerRef.current?.logConfusionSpike(
            confusionScore,
            smooth,
            headPoseData,
            0.85
          );

        }

        // ENGAGEMENT SCORE - Enhanced with Head Pose & Eye Tracking
        const focusScore =
          aiEngineRef.current
            .calculateFocusWithHeadPose(
              headPoseData,
              eyeData,
              gazeTracking
            );

        let score = focusScore;

        if (smooth.angry > 0.5)
          score -= 20;

        if (smooth.sad > 0.5)
          score -= 10;

        if (confusionScore > 50)
          score -= 15;

        if (ear.smoothedEAR < 0.20)
          score -= 25;

        const finalScore =
          Math.max(
            0,
            Math.min(100, score)
          );

        if (finalScore < 30) {

          behaviorEventLoggerRef.current?.logFocusLost(
            finalScore,
            0.8,
            gazeTracking
          );

        }

        setEngagementScore(
          finalScore
        );

        // HISTORY
        setEmotionHistory(prev => [

          ...prev.slice(-19),

          {
            time:
              `${Math.floor(
                elapsedTime / 60
              )}m`,

            engagement:
              finalScore,

            focus:
              focusCount,

            sleep:
              sleepCount,
          },

        ]);

        // ALERTS
        const newAlerts = [];

        if (ear.smoothedEAR < 0.20) {

          newAlerts.push({

            type: "SLEEP",

            msg:
              " Drowsiness",

          });

        }

        if (finalScore < 50) {

          newAlerts.push({

            type:
              "LOW_ATTENTION",

            msg:
              " Low Attention",

          });

        }

        if (
          smooth.angry > 0.5
        ) {

          newAlerts.push({

            type: "STRESS",

            msg:
              " Stress Detected",

          });

        }

        setBehaviorAlerts(
          newAlerts
        );

      }

      animationFrameRef.current =
        requestAnimationFrame(
          detect
        );

    };

    if (cameraActiveRef.current) {
      detect();
    }

  }, [elapsedTime, focusCount, sleepCount]);

  // INSIGHTS
  const generateInsights = () => {

    const insights = [];

    if (focusCount > 20) {

      insights.push(
        " High engagement detected"
      );

    }

    if (sleepCount > 5) {

      insights.push(
        " High drowsiness observed"
      );

    }

    if (stressCount > 3) {

      insights.push(
        " Stress indicators detected"
      );

    }

    setAiInsights(insights);

  };

  // PDF REPORT
  const generatePDFReport =
    async () => {

    try {

      const reportData = {

        focusCount,

        sleepCount,

        stressCount,

        confusionCount,

        multiplePersonCount,

        engagementScore,

        totalDetectionFrames:
          frameCounterRef.current,

        headPoseMetrics: {
          centerPercentage: 50,
          leftPercentage: 20,
          rightPercentage: 20,
          upPercentage: 5,
          downPercentage: 5,
        },

        eyeTrackingMetrics: {
          focusedPercentage: 70,
          distractedPercentage: 20,
          sleepingPercentage: 10,
        },

        standingDetected:
          0,

        leavingSeatDetected:
          0,

        alerts:
          behaviorAlerts,

      };

      const doc =
        reportGeneratorRef.current
          .generateComprehensiveReport(

            {
              duration:
                elapsedTime,

              engagementScore,

              emotionHistory:
                emotionHistory,
            },

            reportData,

            behaviorEventLoggerRef.current
          );

      // Convert PDF to base64 and save via Electron if available
      if (electron.isElectron) {
        const pdfBase64 = doc.output('dataurlstring').split(',')[1];
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `AI_Smart_Classroom_Report_${timestamp}.pdf`;
        
        const result = await electron.savePdf(pdfBase64, filename);
        
        if (result.success) {
          console.log('[App] PDF saved to:', result.path);
          alert(`Report saved to Downloads folder!`);
        } else {
          console.error('[App] PDF save error:', result.error);
          // Fallback to browser download
          doc.save(filename);
        }
      } else {
        // Fallback for web mode (no Electron)
        const timestamp = new Date().toISOString().split('T')[0];
        doc.save(`AI_Smart_Classroom_Report_${timestamp}.pdf`);
      }

    } catch (error) {

      console.error(error);

    }

  };

  // EXPORT SESSION DATA AS JSON
  const exportSessionDataJson = async () => {
    try {
      const sessionData = {
        timestamp: new Date().toISOString(),
        duration: elapsedTime,
        engagementScore,
        metrics: {
          focusCount,
          sleepCount,
          stressCount,
          confusionCount,
          multiplePersonCount,
          totalFrames: frameCounterRef.current,
        },
        emotionHistory,
        alerts: behaviorAlerts,
      };

      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `session_${dateStr}.json`;

      if (electron.isElectron) {
        const result = await electron.saveJson(sessionData, filename);
        if (result.success) {
          alert(`Session data exported to ${filename}`);
        } else {
          console.error('Export error:', result.error);
        }
      } else {
        // Web fallback
        const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('JSON export error:', error);
    }
  };

  // EXPORT SESSION DATA AS CSV
  const exportSessionDataCsv = async () => {
    try {
      // Create CSV header
      const headers = ['Timestamp', 'Duration(sec)', 'Engagement Score', 'Focus Count', 'Sleep Count', 'Stress Count', 'Confusion Count', 'Multiple Persons'];
      
      // Create CSV row
      const row = [
        new Date().toISOString(),
        elapsedTime,
        engagementScore,
        focusCount,
        sleepCount,
        stressCount,
        confusionCount,
        multiplePersonCount,
      ];

      // Create emotion history CSV
      let emotionCsv = 'Timestamp,Emotion,Confidence\n';
      emotionHistory.forEach(entry => {
        if (entry.timestamp && entry.dominant) {
          emotionCsv += `${entry.timestamp},${entry.dominant},${entry.confidence || 0}\n`;
        }
      });

      const csvContent = [headers.join(','), row.join(',')].join('\n') + '\n\n' + emotionCsv;
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `session_${dateStr}.csv`;

      if (electron.isElectron) {
        const result = await electron.saveCsv(csvContent, filename);
        if (result.success) {
          alert(`Session data exported to ${filename}`);
        } else {
          console.error('Export error:', result.error);
        }
      } else {
        // Web fallback
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('CSV export error:', error);
    }
  };

  // EXPORT BEHAVIOR EVENTS
  const exportBehaviorEvents = async () => {
    try {
      if (!behaviorEventLoggerRef.current || !dbServiceRef.current) {
        alert('No behavior data available');
        return;
      }

      // Get all logged events
      const buffer = behaviorEventLoggerRef.current.getBuffer();
      
      const eventsData = {
        exportedAt: new Date().toISOString(),
        totalEvents: buffer.length,
        events: buffer,
      };

      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `behavior_events_${dateStr}.json`;

      if (electron.isElectron) {
        const result = await electron.saveJson(eventsData, filename);
        if (result.success) {
          alert(`Behavior events exported to ${filename} (${buffer.length} events)`);
        } else {
          console.error('Export error:', result.error);
        }
      } else {
        // Web fallback
        const blob = new Blob([JSON.stringify(eventsData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Events export error:', error);
    }
  };

  return (

    <div className="min-h-screen bg-[#f4f7fb] p-3">

      <div className="max-w-[1600px] mx-auto bg-white rounded-[24px] border border-gray-200 shadow-sm p-4">

        {/* HEADER */}
        <div className="mb-6">

          <h1 className="text-4xl font-bold text-blue-900 mb-2">
             AI Smart Classroom Monitor
          </h1>

          <p className="text-gray-600 text-sm">
            Real-time student engagement & behavior analysis
            {elapsedTime > 0 && `  Session: ${Math.floor(elapsedTime / 60)}m ${elapsedTime % 60}s`}
          </p>

        </div>

        {/* STATS */}
        <div className="grid grid-cols-5 gap-3 mb-4">

          <div className="bg-white border border-gray-200 rounded-2xl p-3">

            <h2 className="text-xs text-slate-500">
              Focus
            </h2>

            <h1 className="text-3xl font-bold text-blue-600">
              {focusCount}
            </h1>

          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-3">

            <h2 className="text-xs text-slate-500">
              Sleep
            </h2>

            <h1 className="text-3xl font-bold text-purple-600">
              {sleepCount}
            </h1>

          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-3">

            <h2 className="text-xs text-slate-500">
              Stress
            </h2>

            <h1 className="text-3xl font-bold text-red-600">
              {stressCount}
            </h1>

          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-3">

            <h2 className="text-xs text-slate-500">
              Confusion
            </h2>

            <h1 className="text-3xl font-bold text-orange-600">
              {confusionCount}
            </h1>

          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-3">

            <h2 className="text-xs text-slate-500">
              Engagement
            </h2>

            <h1 className="text-3xl font-bold text-green-600">
              {engagementScore.toFixed(0)}%
            </h1>

          </div>

        </div>

        {/* MAIN */}
        <div className="grid grid-cols-3 gap-4">

          {/* VIDEO */}
          <div className="col-span-2 bg-white border border-gray-200 rounded-2xl p-4">

            <div className="flex justify-between items-center mb-3">

              <h2 className="text-2xl font-bold">
                Live Monitoring
              </h2>

              <div className="flex items-center gap-2">

                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>

                <span className="text-red-500 text-sm font-semibold">
                  REC
                </span>

              </div>

            </div>

            <div className="relative w-full">

              <video
                ref={videoRef}
                autoPlay
                muted
                className="w-full rounded-2xl border border-gray-200"
                style={{ display: 'block' }}
              />

              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full rounded-2xl"
                style={{ 
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  zIndex: 10,
                  borderRadius: '1rem',
                  willChange: 'contents',
                  contain: 'strict',
                }}
              />

              <div className="absolute bottom-4 left-4 bg-black/70 text-white px-4 py-2 rounded-xl text-sm">
                {personStatus}
              </div>

              <div className="absolute top-4 right-4 bg-green-100 text-green-700 px-4 py-2 rounded-xl text-sm font-semibold">
                {attentionStatus}
              </div>

            </div>

            <div className="flex gap-4 mt-4 flex-wrap">

              {
                !cameraOn ? (

                  <button
                    onClick={startCamera}
                    className="bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-xl font-semibold"
                  >
                    Start Monitoring
                  </button>

                ) : (

                  <button
                    onClick={stopCamera}
                    className="bg-red-500 hover:bg-red-600 text-white px-5 py-3 rounded-xl font-semibold"
                  >
                     Stop Monitoring
                  </button>

                )
              }

              <button
                onClick={
                  generatePDFReport
                }
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-semibold"
              >
                 Export PDF
              </button>

              <button
                onClick={exportSessionDataJson}
                className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-xl font-semibold"
                disabled={!cameraOn && elapsedTime === 0}
              >
                 Export JSON
              </button>

              <button
                onClick={exportSessionDataCsv}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-semibold"
                disabled={!cameraOn && elapsedTime === 0}
              >
                 Export CSV
              </button>

              <button
                onClick={exportBehaviorEvents}
                className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-xl font-semibold"
                disabled={!cameraOn && elapsedTime === 0}
              >
                 Export Events
              </button>

              <button
                onClick={analyzeVoiceAndFace}
                className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-3 rounded-xl font-semibold disabled:opacity-50"
                disabled={isFusionLoading}
              >
                {isFusionLoading ? "Recording Voice..." : "Analyze Voice + Face"}
              </button>

            </div>

            {fusionError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
                ❌ {fusionError}
              </div>
            )}

            {voiceFusionResult && (
              <div className="mt-4 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-4 shadow-sm">
                <h3 className="text-lg font-bold text-teal-900 mb-2 flex items-center gap-2">
                  <Brain size={20} />
                  Multimodal Emotion Fusion Result
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                  <div className="bg-white p-3 rounded-xl border border-teal-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Fused Emotion</div>
                    <div className="text-xl font-bold text-teal-700 mt-1 capitalize">
                      {voiceFusionResult.final_label}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-teal-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Confidence</div>
                    <div className="text-xl font-bold text-teal-700 mt-1">
                      {Math.round(voiceFusionResult.confidence * 100)}%
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-teal-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Face Emotion</div>
                    <div className="text-xl font-bold text-slate-700 mt-1 capitalize">
                      {voiceFusionResult.face_label}
                    </div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-teal-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Voice Emotion</div>
                    <div className="text-xl font-bold text-slate-700 mt-1 capitalize">
                      {voiceFusionResult.voice_label}
                    </div>
                  </div>
                </div>
                {voiceFusionResult.uncertain && (
                  <p className="text-xs text-amber-700 mt-3 bg-amber-50 border border-amber-100 rounded-lg p-2 font-medium">
                    ⚠️ The fusion engine is uncertain because the facial and vocal emotion predictions conflict or have close confidence margins.
                  </p>
                )}
              </div>
            )}

          </div>

          {/* RIGHT SIDEBAR - EMOTIONS & METRICS */}
          <div className="space-y-4">
            {/* EMOTIONS DISPLAY */}
            <EmotionDisplay 
              emotions={emotions} 
              stressLevel={stressLevel}
              detectionActive={cameraOn}
            />

            {/* DATA PERSISTENCE INFO */}
            {persistence.isInitialized && (
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-2xl p-4">
                <h2 className="text-lg font-bold text-blue-900 mb-3"> Saving</h2>
                
                <div className="space-y-2">
                  <div className="bg-white rounded-xl p-3 border border-green-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Saved Events</div>
                    <div className="text-2xl font-bold text-green-600 mt-1">
                      {persistence.eventCount}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-blue-100">
                    <div className="text-xs text-slate-500 font-semibold uppercase">Status</div>
                    <div className={`text-sm font-semibold mt-1 ${
                      persistence.saveStatus === 'saving' ? 'text-yellow-600' :
                      persistence.saveStatus === 'saved' ? 'text-green-600' :
                      persistence.saveStatus === 'error' ? 'text-red-600' :
                      'text-slate-600'
                    }`}>
                      {persistence.saveStatus === 'saving' && ' Saving...'}
                      {persistence.saveStatus === 'saved' && ' Saved'}
                      {persistence.saveStatus === 'error' && ' Error'}
                      {persistence.saveStatus === 'idle' && ' Ready'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* INSIGHTS */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 mt-4">

          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">

            <Brain size={20} />

            AI Insights

          </h2>

          <div className="space-y-2">

            {
              aiInsights.map(
                (item, index) => (

                  <div
                    key={index}
                    className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs"
                  >
                    {item}
                  </div>

                )
              )
            }

          </div>

          {
            behaviorAlerts.length > 0 && (

              <div className="mt-4">

                <h3 className="text-sm font-semibold mb-2">
                  Alerts
                </h3>

                {
                  behaviorAlerts.map(
                    (alert, index) => (

                      <div
                        key={index}
                        className="bg-red-50 border border-red-200 rounded-lg p-2 text-xs text-red-700 mb-1"
                      >
                        {alert.msg}
                      </div>

                    )
                  )
                }

              </div>

            )
          }

        </div>

        {/* GRAPH */}
        {
          emotionHistory.length > 3 && (

            <div className="bg-white border border-gray-200 rounded-2xl p-4 mt-4">

              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">

                <TrendingUp size={24} />

                Analytics

              </h2>

              <ResponsiveContainer
                width="100%"
                height={300}
              >

                <LineChart
                  data={emotionHistory}
                >

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="time" />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="engagement"
                    stroke="#10b981"
                    name="Engagement Score"
                  />

                </LineChart>

              </ResponsiveContainer>

            </div>

          )
        }

      </div>

    </div>

  );
}

export default App;
