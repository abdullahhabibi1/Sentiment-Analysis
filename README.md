# AI Smart Classroom Monitor

Real-time student engagement and emotion analysis using MediaPipe face mesh tracking, jsPDF report generation, and a Flask voice-analysis backend.

---

## Features

- Real-time face mesh tracking via **MediaPipe FaceLandmarker** running in a Web Worker (non-blocking)
- Emotion detection (happy, neutral, sad, angry, fearful, surprised) with per-session averages
- Engagement scoring, focus/drowsiness/stress/confusion event tracking
- Head pose direction tracking (Center / Left / Right / Up / Down)
- Attention state analysis (Focused / Distracted / Away)
- Comprehensive PDF report generated on session end — no JSON files, PDF only
- Flask backend for voice + face fusion analysis (optional, app works without it)

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| npm | 9+ |
| Python | 3.10+ |
| pip | latest |

---

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/abdullahhabibi1/Sentiment-Analysis.git
cd Sentiment-Analysis
```

### 2. Install frontend dependencies

```bash
cd smart-classroom-ai
npm install
```

### 3. Install Python backend dependencies

From the **repo root**:

```bash
pip install -r requirements.txt
```

> If using a virtual environment (recommended):
> ```bash
> python -m venv .venv
> # Windows
> .venv\Scripts\activate
> # macOS / Linux
> source .venv/bin/activate
> pip install -r requirements.txt
> ```

---

## Running the app

### Option A — Browser (development, recommended for quick start)

```bash
# Terminal 1 — Python backend (optional, enables voice fusion)
python voice_server.py

# Terminal 2 — Vite dev server
cd smart-classroom-ai
npm run dev
```

Then open the URL printed by Vite (usually `http://localhost:5173`).

### Option B — Electron desktop app

```bash
# Terminal 1 — Python backend (optional)
python voice_server.py

# Terminal 2 — Electron + Vite
cd smart-classroom-ai
npm run dev:electron
# In a third terminal (after Vite is ready):
npm run start:electron
```

### Option C — Build packaged Electron app (Windows)

```bash
cd smart-classroom-ai
npm run build:electron:win
```

The installer is output to `smart-classroom-ai/dist-electron/`.

---

## Project structure

```
Sentiment-Analysis/
├── fusion.py                  # Face + voice emotion fusion logic
├── voice_server.py            # Flask API server
├── voice_emotion.py           # Legacy ML emotion classifier (optional)
├── requirements.txt           # Python dependencies
└── smart-classroom-ai/
    ├── public/
    │   └── mediapipe/         # MediaPipe WASM + model assets (bundled)
    │       ├── face_landmarker.task
    │       └── wasm/
    ├── src/
    │   ├── App.jsx            # Main application
    │   └── services/
    │       ├── MediaPipeFaceTracker.js    # Worker-based face detection
    │       ├── face-tracker-worker.js     # Web Worker (WASM runs here)
    │       ├── landmarkAdapter.js         # MediaPipe → face-api landmark mapping
    │       ├── ReportGenerator.js         # jsPDF comprehensive report
    │       └── ...
    └── package.json
```

---

## How the report works

Click **Stop Monitoring** to end a session. A PDF is automatically downloaded containing:

- Cover page with session metadata
- Executive dashboard (6 KPI cards)
- Emotion analysis with bar charts and per-emotion breakdown
- Attention & focus analysis with distribution bars
- Behavioral event breakdown (sleep, stress, confusion, multiple persons)
- Engagement timeline line chart
- Head pose & gaze analysis
- AI-generated assessment narrative
- Prioritised recommendations (HIGH / MEDIUM / LOW)

---

## Notes

- The MediaPipe model (`face_landmarker.task`) and WASM files are included in `public/mediapipe/` — no download required at runtime.
- The Python backend (`voice_server.py`) is optional. If it is not running, voice fusion is silently skipped and the rest of the app works normally.
- The app requires camera permission in the browser. No audio permission is requested (voice analysis uses the backend mic if the server is running).
